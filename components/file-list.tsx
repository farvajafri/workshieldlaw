import { FileArchive, FileImage, FileSpreadsheet, FileText, Lock, Mail, Trash2 } from 'lucide-react';
import { deleteAttachment } from '@/app/file-actions';
import { formatBytes, timeAgo } from '@/lib/format';
import { SubmitButton } from './forms';
import { cn } from './ui';

export type ListedFile = {
  id: string;
  name: string;
  size: number;
  contentType: string;
  scope?: string;
  uploaderName?: string;
  createdAt?: Date | string;
};

function iconFor(type: string) {
  if (type.startsWith('image/')) return FileImage;
  if (/sheet|excel|csv/.test(type)) return FileSpreadsheet;
  if (/zip/.test(type)) return FileArchive;
  if (/outlook|rfc822/.test(type)) return Mail;
  return FileText;
}

export function FileList({
  files,
  canDelete,
  showConfidential,
  compact,
}: {
  files: ListedFile[];
  canDelete?: (f: ListedFile) => boolean;
  showConfidential?: boolean;
  compact?: boolean;
}) {
  if (!files.length) return null;
  return (
    <ul className={cn('space-y-1.5', compact && 'space-y-1')}>
      {files.map((f) => {
        const Icon = iconFor(f.contentType);
        return (
          <li
            key={f.id}
            className={cn(
              'flex items-center gap-3 rounded-lg border border-slate-200 bg-white',
              compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
            )}
          >
            <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <div className="min-w-0 flex-1">
              <a
                href={`/api/files/${f.id}`}
                target="_blank"
                rel="noreferrer"
                className="block truncate text-sm font-medium text-slate-800 hover:text-indigo-700 hover:underline"
              >
                {f.name}
              </a>
              {!compact && (
                <div className="text-xs text-slate-400">
                  {[formatBytes(f.size), f.uploaderName, f.createdAt ? timeAgo(f.createdAt) : null].filter(Boolean).join(' · ')}
                </div>
              )}
            </div>
            {showConfidential && f.scope === 'private' && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                <Lock className="h-3 w-3" aria-hidden /> Confidential
              </span>
            )}
            {compact && <span className="text-xs text-slate-400">{formatBytes(f.size)}</span>}
            {canDelete?.(f) && (
              <form action={deleteAttachment}>
                <input type="hidden" name="id" value={f.id} />
                <SubmitButton variant="ghost" size="sm" className="px-1.5 text-slate-400 hover:text-red-600" confirm={`Remove ${f.name}?`}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  <span className="sr-only">Remove {f.name}</span>
                </SubmitButton>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}
