import Link from 'next/link';
import type { ThreadSummary } from '@/lib/data';
import { displayName, timeAgo } from '@/lib/format';
import { Avatar, TypeIcon, cn } from './ui';

export function ThreadList({ threads, activeKey }: { threads: ThreadSummary[]; activeKey?: string }) {
  if (threads.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-slate-500">No conversations yet.</p>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {threads.map((t) => {
        const key = `${t.projectId}:${t.attorneyId}`;
        const active = key === activeKey;
        return (
          <li key={key}>
            <Link
              href={`/messages/${t.projectId}/${t.attorneyId}`}
              className={cn('flex gap-3 px-4 py-3 transition', active ? 'bg-indigo-50/70' : 'hover:bg-slate-50')}
            >
              {t.counterpart ? <Avatar person={t.counterpart} /> : <span className="h-9 w-9 rounded-full bg-slate-100" />}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className={cn('truncate text-sm', t.unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-800')}>
                    {t.counterpart ? displayName(t.counterpart) : 'Attorney'}
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(t.lastAt)}</span>
                </div>
                <div className="flex items-center gap-1 truncate text-xs text-slate-500">
                  <TypeIcon type={t.engagementType} className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t.projectTitle}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <p className={cn('flex-1 truncate text-xs', t.unread ? 'text-slate-800' : 'text-slate-500')}>
                    {t.lastFromMe && 'You: '}
                    {t.lastBody}
                  </p>
                  {t.unread > 0 && (
                    <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[10px] font-semibold text-white">{t.unread}</span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
