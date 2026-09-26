import { SignupForm } from '@/components/auth/signup-form';

export const metadata = {
  title: 'Create account — AlphaPicks',
  description: 'Create your AlphaPicks account.',
};

export default async function SignupPage({ searchParams }) {
  const params = await searchParams;
  return <SignupForm next={typeof params.next === 'string' ? params.next : '/dashboard'} />;
}
