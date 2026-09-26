import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export const metadata = {
  title: 'Reset password — AlphaPicks',
  description: 'Request a password reset link.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
