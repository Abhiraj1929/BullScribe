'use client';

/** Loads checkout.js on demand (only when a payment is started). */
export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay checkout requires a browser.'));
  }
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Could not load Razorpay checkout.'));
    document.body.appendChild(script);
  });
}

/**
 * Opens the Razorpay modal for the payload returned by /api/checkout.
 *
 * @param {object} payload  response of POST /api/checkout
 * @param {object} handlers
 * @param {(result: {type: string, verified?: boolean}) => void} handlers.onSuccess
 * @param {() => void} [handlers.onClose]
 * @param {(message: string) => void} [handlers.onError]
 */
export async function openRazorpayCheckout(payload, { onSuccess, onClose, onError } = {}) {
  await loadRazorpayScript();

  const isSubscription = payload.type === 'subscription';

  const options = {
    key: payload.key,
    name: 'Bullscribe',
    description: payload.plan?.name || 'Subscription',
    image: undefined,
    prefill: {
      name: payload.user?.name || '',
      email: payload.user?.email || '',
    },
    notes: { plan: payload.plan?.code },
    theme: { color: '#059669' },
    modal: {
      ondismiss: () => onClose?.(),
    },
    handler: async (response) => {
      try {
        if (isSubscription) {
          onSuccess?.({ type: 'subscription', ...response });
          return;
        }

        const res = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          onError?.(data.error || 'Payment could not be verified.');
          return;
        }

        onSuccess?.({ type: 'one_time', verified: true });
      } catch {
        onError?.('Payment verification failed. Contact support if you were charged.');
      }
    },
  };

  if (isSubscription) {
    options.subscription_id = payload.subscriptionId;
  } else {
    options.order_id = payload.orderId;
  }

  const razorpay = new window.Razorpay(options);
  razorpay.on('payment.failed', (response) => {
    onError?.(response?.error?.description || 'Payment failed. Please try again.');
  });
  razorpay.open();
}
