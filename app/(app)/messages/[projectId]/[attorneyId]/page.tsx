import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ThreadList } from '@/components/threads';
import { Avatar, Card, StatusBadge, TypeBadge, cn } from '@/components/ui';
import {
  canUseThread,
  getOpportunity,
  getPerson,
  getThreadMessages,
  listThreads,
  markThreadRead,
} from '@/lib/data';
import { displayName, timeAgo } from '@/lib/format';
import { requireUser } from '@/lib/session';
import { markNotificationsRead } from '@/lib/notify';
import { listMessageFiles } from '@/lib/files';
import { uploadLimits } from '@/lib/storage';
import { FileList } from '@/components/file-list';
import { Composer } from './composer';

export const metadata: Metadata = { title: 'Messages' };

export default async function ThreadPage({ params }: { params: Promise<{ projectId: string; attorneyId: string }> }) {
  const u = await requireUser();
  const { projectId, attorneyId } = await params;
  const row = await getOpportunity(projectId);
  if (!row) notFound();
  const { p, poster } = row;
  const isOwner = p.clientId === u.id;
  if (!isOwner && attorneyId !== u.id) notFound();
  if (attorneyId === p.clientId) notFound();

  const [counterpart, canWrite] = await Promise.all([
    isOwner ? getPerson(attorneyId) : Promise.resolve(poster),
    canUseThread(p, attorneyId, u.id),
  ]);
  if (!counterpart) notFound();
  await Promise.all([
    markThreadRead(p.id, attorneyId, u.id),
    markNotificationsRead(u.id, { groupKey: `thread:${p.id}:${attorneyId}` }),
  ]);
  const [messages, threads] = await Promise.all([getThreadMessages(p.id, attorneyId), listThreads(u.id)]);
  const files = await listMessageFiles(messages.map((m) => m.id));
  // An attorney with no history on a closed posting has nothing to see here.
  if (!isOwner && !canWrite && messages.length === 0) notFound();

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Card className="hidden max-h-[calc(100vh-8rem)] overflow-y-auto lg:block">
        <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">Messages</div>
        <ThreadList threads={threads} activeKey={`${p.id}:${attorneyId}`} />
      </Card>

      <Card className="flex h-[calc(100vh-8rem)] min-h-[480px] flex-col overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-3">
          <Link href="/messages" className="text-sm text-slate-500 hover:text-slate-800 lg:hidden">←</Link>
          <Avatar person={counterpart} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900">
              {isOwner ? <Link href={`/lawyers/${counterpart.id}`} className="hover:text-indigo-700">{displayName(counterpart)}</Link> : displayName(counterpart)}
            </div>
            <Link href={`/opportunities/${p.id}`} className="flex items-center gap-2 truncate text-xs text-slate-500 hover:text-indigo-700">
              <TypeBadge type={p.engagementType} />
              <span className="truncate">{p.title}</span>
            </Link>
          </div>
          <StatusBadge status={p.status} />
        </div>

        <div className="flex flex-1 flex-col-reverse overflow-y-auto bg-slate-50/60 px-5 py-4">
          <div className="space-y-3">
            {messages.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                {isOwner ? 'Start the conversation.' : 'Ask the poster anything about this opportunity.'}
              </p>
            )}
            {messages.map((m) => {
              const mine = m.senderId === u.id;
              return (
                <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                  <div className="max-w-[80%]">
                    {m.body && (
                      <div
                        className={cn(
                          'whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                          mine ? 'rounded-br-md bg-indigo-600 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-800',
                        )}
                      >
                        {m.body}
                      </div>
                    )}
                    {files.has(m.id) && (
                      <div className={cn('mt-1.5 w-72 max-w-full', mine && 'ml-auto')}>
                        <FileList files={files.get(m.id)!} compact />
                      </div>
                    )}
                    <div className={cn('mt-1 text-[11px] text-slate-400', mine && 'text-right')}>{timeAgo(m.createdAt)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {canWrite ? (
          <Composer projectId={p.id} attorneyId={attorneyId} limits={uploadLimits()} />
        ) : (
          <div className="border-t border-slate-200 bg-white px-5 py-4 text-center text-sm text-slate-500">This conversation is closed.</div>
        )}
      </Card>
    </div>
  );
}
