'use client';

import { useState } from 'react';
import { FileText, Send, X } from 'lucide-react';
import { sendMessage } from '@/app/actions';
import { Alert, SubmitButton, useFormAction } from '@/components/forms';
import { Uploader, type UploadLimits, type UploadedFile } from '@/components/uploader';
import { formatBytes } from '@/lib/format';

export function Composer({ projectId, attorneyId, limits }: { projectId: string; attorneyId: string; limits: UploadLimits }) {
  const { state, pending, onSubmit, ref } = useFormAction(sendMessage, { resetOnSuccess: true });
  const [files, setFiles] = useState<UploadedFile[]>([]);
  // Clear attached files once the message is sent.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setFiles([]);
  }

  return (
    <form ref={ref} onSubmit={onSubmit} className="border-t border-slate-200 bg-white p-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="attorneyId" value={attorneyId} />
      {files.map((f) => (
        <input key={f.id} type="hidden" name="attachmentIds" value={f.id} />
      ))}
      {state?.error && <Alert tone="error" className="mb-2">{state.error}</Alert>}
      {files.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Attached files">
          {files.map((f) => (
            <li key={f.id} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 py-1 pl-2 pr-1 text-xs text-slate-700">
              <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden />
              <span className="max-w-48 truncate font-medium">{f.name}</span>
              <span className="text-slate-400">{formatBytes(f.size)}</span>
              <button
                type="button"
                aria-label={`Don’t send ${f.name}`}
                onClick={() => setFiles((list) => list.filter((x) => x.id !== f.id))}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <Uploader
          projectId={projectId}
          kind="message"
          attorneyId={attorneyId}
          limits={limits}
          variant="icon"
          label="Attach files"
          onUploaded={(f) => setFiles((list) => [...list, f])}
        />
        <textarea
          name="body"
          rows={2}
          required={files.length === 0}
          placeholder={files.length ? 'Add a note (optional)…' : 'Write a message…'}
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
      <p className="mt-1 text-[11px] text-slate-400">Ctrl/⌘ + Enter to send · Files up to {formatBytes(limits.maxBytes)}</p>
    </form>
  );
}
