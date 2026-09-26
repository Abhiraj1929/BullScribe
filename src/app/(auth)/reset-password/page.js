import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata = {
  title: 'Choose a new password — Bullscribe',
  description: 'Set a new password for your Bullscribe account.',
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
