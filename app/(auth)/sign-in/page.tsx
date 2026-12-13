import type { Metadata } from 'next';
import { googleSignInEnabled } from '@/lib/auth';
import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return <SignInForm google={googleSignInEnabled} />;
}
