'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import type { ActionState } from '@/app/actions';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { btn, cn } from './ui';

type BtnProps = {
  children: React.ReactNode;
  pendingText?: string;
  variant?: Parameters<typeof btn>[0];
  size?: Parameters<typeof btn>[1];
  className?: string;
  name?: string;
  value?: string;
  /** Ask before submitting (destructive actions). */
  confirm?: string;
  disabled?: boolean;
  /** Pending state for forms submitted via useFormAction (useFormStatus can't see those). */
  pending?: boolean;
};

export function SubmitButton({ children, pendingText, variant = 'primary', size = 'md', className, name, value, confirm, disabled, pending: pendingProp }: BtnProps) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      className={btn(variant, size, className)}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
          {pendingText ?? 'Working…'}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function Alert({ tone, children, className }: { tone: 'error' | 'success' | 'info'; children: React.ReactNode; className?: string }) {
  const Icon = tone === 'success' ? CircleCheck : TriangleAlert;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm',
        {
          error: 'border-red-200 bg-red-50 text-red-800',
          success: 'border-green-200 bg-green-50 text-green-800',
          info: 'border-indigo-200 bg-indigo-50 text-indigo-800',
        }[tone],
        className,
      )}
    >
      {tone !== 'info' && <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
      <div>{children}</div>
    </div>
  );
}

export function FormMessage({ state }: { state: { error?: string; message?: string } | null }) {
  if (state?.error) return <Alert tone="error">{state.error}</Alert>;
  if (state?.message) return <Alert tone="success">{state.message}</Alert>;
  return null;
}

/**
 * Submit a form to a server action without React's automatic form reset, so a
 * validation error doesn't wipe what the user typed. Optionally clears the form
 * after a successful submit.
 */
export function useFormAction(
  action: (state: ActionState, fd: FormData) => Promise<ActionState>,
  opts: { resetOnSuccess?: boolean } = {},
) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const { resetOnSuccess } = opts;
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  }
  return { state, pending, onSubmit, ref };
}
