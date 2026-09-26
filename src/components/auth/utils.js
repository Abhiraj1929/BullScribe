'use client';

/** Only allow same-origin relative paths as post-login destinations. */
export function safeNextPath(next) {
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return '/dashboard';
}

export function readableAuthError(error) {
  const message = error?.message ?? String(error ?? '');
  const map = {
    'Invalid login credentials': 'Incorrect email or password.',
    'Email not confirmed': 'Please confirm your email first — check your inbox.',
    'User already registered': 'An account with this email already exists.',
    'Password should be at least 6 characters': 'Password must be at least 6 characters.',
    'Signup requires a valid password': 'Please choose a stronger password.',
    'Failed to fetch': 'Network error — please try again.',
  };
  return map[message] || message || 'Something went wrong. Please try again.';
}
