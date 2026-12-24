'use client';

import { useRef, useState } from 'react';
import { CircleCheck, Lock, Paperclip, TriangleAlert, Users, X } from 'lucide-react';
import { finishUpload, startUpload, type UploadKind } from '@/app/file-actions';
import { formatBytes } from '@/lib/format';
import { btn, cn } from './ui';

export type UploadedFile = { id: string; name: string; size: number };
export type UploadLimits = { maxBytes: number; accept: string };

type Item = { key: string; name: string; size: number; progress: number; error?: string; done?: boolean };

function put(url: string, file: File, headers: Record<string, string>, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error('Network error while uploading'));
    xhr.send(file);
  });
}

/**
 * Uploads files to an engagement. Without onUploaded the page refreshes to show
 * them; with it (the message composer) the caller collects them instead.
 */
export function Uploader({
  projectId,
  kind,
  attorneyId,
  allowConfidential,
  defaultConfidential = false,
  limits,
  label = 'Attach files',
  onUploaded,
  variant = 'button',
}: {
  projectId: string;
  kind: UploadKind;
  attorneyId?: string;
  allowConfidential?: boolean;
  defaultConfidential?: boolean;
  limits: UploadLimits;
  label?: string;
  onUploaded?: (f: UploadedFile) => void;
  variant?: 'button' | 'icon';
}) {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [confidential, setConfidential] = useState(defaultConfidential);
  const update = (key: string, patch: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  async function uploadOne(file: File, key: string) {
    if (file.size > limits.maxBytes) {
      update(key, { error: `Too large. Files can be up to ${formatBytes(limits.maxBytes)}.` });
      return;
    }
    try {
      const start = await startUpload({ projectId, kind, attorneyId, confidential, name: file.name, size: file.size });
      if ('error' in start) return update(key, { error: start.error });
      await put(start.url, file, start.headers, (p) => update(key, { progress: p }));
      const done = await finishUpload(start.id, { refresh: !onUploaded });
      if (done.error) return update(key, { error: done.error });
      update(key, { done: true, progress: 1 });
      onUploaded?.({ id: start.id, name: file.name, size: file.size });
      // Successful rows clear themselves; the file now shows in its list.
      setTimeout(() => setItems((list) => list.filter((i) => i.key !== key)), onUploaded ? 0 : 1500);
    } catch (e) {
      update(key, { error: e instanceof Error ? e.message : 'Upload failed' });
    }
  }

  function onPick(files: FileList | null) {
    if (!files?.length) return;
    const batch = [...files].map((f) => ({ file: f, key: `${f.name}-${f.size}-${Math.random().toString(36).slice(2)}` }));
    setItems((list) => [...list, ...batch.map(({ file, key }) => ({ key, name: file.name, size: file.size, progress: 0 }))]);
    // Up to three at a time.
    const queue = [...batch];
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await uploadOne(next.file, next.key);
    };
    void Promise.all([worker(), worker(), worker()]);
    if (input.current) input.current.value = '';
  }

  const busy = items.some((i) => !i.done && !i.error);

  const floating = variant === 'icon';
  return (
    <div className={cn(floating ? 'relative' : 'space-y-2')}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          multiple
          accept={limits.accept}
          className="sr-only"
          aria-label={label}
          onChange={(e) => onPick(e.target.files)}
        />
        {variant === 'icon' ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label={label}
            title={label}
          >
            <Paperclip className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={() => input.current?.click()} className={btn('secondary', 'sm')}>
            <Paperclip className="h-4 w-4" aria-hidden /> {busy ? 'Uploading…' : label}
          </button>
        )}
        {allowConfidential && (
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium" role="radiogroup" aria-label="Who can see new files">
            {[
              { value: false, text: 'Visible to applicants', icon: Users },
              { value: true, text: 'Confidential', icon: Lock },
            ].map((o) => (
              <button
                key={o.text}
                type="button"
                role="radio"
                aria-checked={confidential === o.value}
                onClick={() => setConfidential(o.value)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 transition',
                  confidential === o.value ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                <o.icon className="h-3 w-3" aria-hidden /> {o.text}
              </button>
            ))}
          </div>
        )}
      </div>
      {items.length > 0 && (
        <ul className={cn('space-y-1.5', floating && 'absolute bottom-full left-0 z-10 mb-2 w-72 rounded-lg bg-white p-1.5 shadow-lg ring-1 ring-slate-200')}>
          {items.map((i) => (
            <li key={i.key} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                {i.error ? (
                  <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden />
                ) : i.done ? (
                  <CircleCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                ) : null}
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{i.name}</span>
                <span className="text-slate-400">{formatBytes(i.size)}</span>
                {i.error && (
                  <button
                    type="button"
                    aria-label={`Dismiss ${i.name}`}
                    onClick={() => setItems((list) => list.filter((x) => x.key !== i.key))}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                )}
              </div>
              {i.error ? (
                <p className="mt-1 text-red-600" role="alert">{i.error}</p>
              ) : (
                !i.done && (
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${Math.max(4, i.progress * 100)}%` }} />
                  </div>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
