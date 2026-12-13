'use client';

import { Send } from 'lucide-react';
import { sendMessage } from '@/app/actions';
import { Alert, SubmitButton, useFormAction } from '@/components/forms';

export function Composer({ projectId, attorneyId }: { projectId: string; attorneyId: string }) {
  const { state, pending, onSubmit, ref } = useFormAction(sendMessage, { resetOnSuccess: true });
  return (
    <form ref={ref} onSubmit={onSubmit} className="border-t border-slate-200 bg-white p-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="attorneyId" value={attorneyId} />
      {state?.error && <Alert tone="error" className="mb-2">{state.error}</Alert>}
      <div className="flex items-end gap-2">
        <textarea
          name="body"
          rows={2}
          required
          placeholder="Write a message…"
          aria-label="Message"
          className="input resize-none"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <SubmitButton pending={pending} pendingText="Sending">
          <Send className="h-4 w-4" aria-hidden /> Send
        </SubmitButton>
      </div>
      <p className="mt-1 text-[11px] text-slate-400">Ctrl/⌘ + Enter to send</p>
    </form>
  );
}
