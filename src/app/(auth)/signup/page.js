import { SignupForm } from '@/components/auth/signup-form';

export const metadata = {
  title: 'Create account — Bullscribe',
  description: 'Create your Bullscribe account.',
};

export default async function SignupPage({ searchParams }) {
  const params = await searchParams;
  return <SignupForm next={typeof params.next === 'string' ? params.next : '/dashboard'} />;
}
