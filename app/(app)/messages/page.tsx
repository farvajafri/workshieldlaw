import type { Metadata } from 'next';
import { MessageSquare } from 'lucide-react';
import { ThreadList } from '@/components/threads';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { listThreads } from '@/lib/data';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Messages' };

export default async function MessagesPage() {
  const u = await requireUser();
  const threads = await listThreads(u.id);
  return (
    <>
      <PageHeader title="Messages" subtitle="Conversations with posters and attorneys, one thread per opportunity." />
      {threads.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          body="Message an attorney from their proposal, or ask a poster a question from any open opportunity."
        />
      ) : (
        <Card className="overflow-hidden">
          <ThreadList threads={threads} />
        </Card>
      )}
    </>
  );
}
