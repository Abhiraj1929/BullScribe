import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata = {
  title: 'Choose a new password — AlphaPicks',
  description: 'Set a new password for your AlphaPicks account.',
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
