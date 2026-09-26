import { LoginForm } from '@/components/auth/login-form';

export const metadata = {
  title: 'Sign in — AlphaPicks',
  description: 'Sign in to your AlphaPicks account.',
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  return (
    <LoginForm
      next={typeof params.next === 'string' ? params.next : '/dashboard'}
      initialError={typeof params.error === 'string' ? params.error : null}
    />
  );
}
