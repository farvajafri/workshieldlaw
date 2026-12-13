import type { Metadata } from 'next';
import { googleSignInEnabled } from '@/lib/auth';
import { SignUpForm } from './sign-up-form';

export const metadata: Metadata = { title: 'Create your account' };

export default function SignUpPage() {
  return <SignUpForm google={googleSignInEnabled} />;
}
