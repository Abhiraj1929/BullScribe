import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export const metadata = {
  title: 'Reset password — Bullscribe',
  description: 'Request a password reset link.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
