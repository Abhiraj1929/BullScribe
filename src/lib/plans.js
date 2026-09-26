/**
 * Single source of truth for every plan the platform sells.
 *
 * Prices are stored in INR (whole rupees) and converted to paise when the
 * Razorpay API is called (Razorpay amounts are always in the smallest
 * currency unit).
 *
 * Two checkout types are supported:
 *   - 'subscription' -> Razorpay Subscriptions (recurring, needs a Plan id)
 *   - 'one_time'     -> Razorpay Orders + signature verified payment
 */

const MONTHLY_FEATURES = [
  '2 fresh stock ideas every week',
  'Buy range, target & stop-loss levels',
  'Entry rationale for every call',
  'Email + dashboard alerts',
  'Cancel anytime',
];

const ANNUAL_FEATURES = [
  'Everything in Monthly',
  '4 fresh stock ideas every week',
  'Sector & macro deep-dives',
  'Portfolio review checklist',
  'Priority email support',
  '2 months free vs monthly billing',
];

const LIFETIME_FEATURES = [
  'Everything in Annual',
  'One-time payment, lifetime access',
  'Early access to IPO notes',
  'Direct Q&A with the research desk',
  'All future features included',
];

export const PLANS = [
  {
    code: 'monthly',
    name: 'Monthly',
    tagline: 'Try the research desk month to month',
    price: 1000,
    currency: 'INR',
    interval: 'month',
    billingLabel: '₹1,000 / month',
    priceLabel: '₹1,000',
    periodLabel: '/ month',
    type: 'subscription',
    razorpayPlanIdEnv: 'RAZORPAY_PLAN_ID_MONTHLY',
    features: MONTHLY_FEATURES,
    highlighted: false,
  },
  {
    code: 'annual',
    name: 'Annual',
    tagline: 'Most popular — best value for serious investors',
    price: 10000,
    currency: 'INR',
    interval: 'year',
    billingLabel: '₹10,000 / year',
    priceLabel: '₹10,000',
    periodLabel: '/ year',
    type: 'subscription',
    razorpayPlanIdEnv: 'RAZORPAY_PLAN_ID_ANNUAL',
    features: ANNUAL_FEATURES,
    highlighted: true,
  },
  {
    code: 'lifetime',
    name: 'Lifetime',
    tagline: 'Pay once, never think about billing again',
    price: 29999,
    currency: 'INR',
    interval: 'lifetime',
    billingLabel: '₹29,999 one-time',
    priceLabel: '₹29,999',
    periodLabel: 'one-time',
    type: 'one_time',
    razorpayPlanIdEnv: null,
    features: LIFETIME_FEATURES,
    highlighted: false,
  },
];

export function getPlan(planCode) {
  return PLANS.find((plan) => plan.code === planCode) ?? null;
}

export function getPlanByRazorpayPlanId(planId) {
  return (
    PLANS.find(
      (plan) =>
        plan.razorpayPlanIdEnv &&
        process.env[plan.razorpayPlanIdEnv] === planId
    ) ?? null
  );
}

/** Amount in paise, the unit Razorpay expects. */
export function planAmountInPaise(plan) {
  return Math.round(plan.price * 100);
}

export function formatINR(amount, options = {}) {
  const { decimals = 0 } = options;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export const LIFETIME_PLAN_CODE = 'lifetime';

/** Paid period granted by one successful charge of a plan (null = lifetime). */
export function planPeriodDays(planCode) {
  switch (planCode) {
    case 'monthly':
      return 30;
    case 'annual':
      return 365;
    case LIFETIME_PLAN_CODE:
      return null;
    default:
      return null;
  }
}

/** How many charges a Razorpay subscription may collect in total. */
export function planTotalCount(plan) {
  return plan.code === 'annual' ? 10 : 60;
}
