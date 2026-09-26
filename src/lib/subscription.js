const DAY_MS = 24 * 60 * 60 * 1000;

/** Statuses Razorpay reports while a subscription is billing normally. */
const ACTIVE_STATUSES = ['active', 'authenticated'];

/**
 * Derives the UI/gating state from a raw `subscriptions` row.
 * A row is active when Razorpay says it is billing AND the paid period has
 * not elapsed yet.
 */
export function getSubscriptionState(subscription) {
  if (!subscription) {
    return {
      isActive: false,
      status: 'none',
      label: 'No subscription',
      tone: 'muted',
      daysRemaining: 0,
      endsAt: null,
    };
  }

  const endsAt = subscription.current_period_end
    ? new Date(subscription.current_period_end)
    : null;
  const expired = endsAt ? endsAt.getTime() <= Date.now() : false;
  const activeStatus = ACTIVE_STATUSES.includes(subscription.status);
  const isActive = activeStatus && !expired;

  const daysRemaining = endsAt
    ? Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / DAY_MS))
    : null;

  let label;
  let tone;

  if (isActive) {
    label = subscription.cancel_at_period_end
      ? 'Active — cancels at period end'
      : 'Active';
    tone = 'success';
  } else if (expired) {
    label = 'Expired';
    tone = 'warning';
  } else if (subscription.status === 'cancelled') {
    label = 'Canceled';
    tone = 'muted';
  } else if (subscription.status === 'paused' || subscription.status === 'halted') {
    label = subscription.status === 'paused' ? 'Paused' : 'Payment failed';
    tone = 'warning';
  } else if (subscription.status === 'created' || subscription.status === 'pending') {
    label = 'Payment pending';
    tone = 'warning';
  } else {
    label = subscription.status;
    tone = 'muted';
  }

  return { isActive, status: subscription.status, label, tone, daysRemaining, endsAt };
}

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
