import type { Metadata } from 'next';
import { isEngagementType } from '@/lib/constants';
import { paymentsEnabled, platformFeePercent } from '@/lib/config';
import { requireUser } from '@/lib/session';
import { PostWizard } from './wizard';

export const metadata: Metadata = { title: 'Post work' };

export default async function PostPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  const { type } = await searchParams;
  return (
    <PostWizard
      initialType={isEngagementType(type) ? type : null}
      defaultState={u.barState ?? ''}
      feePercent={paymentsEnabled() ? platformFeePercent() : 0}
    />
  );
}
