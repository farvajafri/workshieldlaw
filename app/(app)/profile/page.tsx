import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert } from '@/components/forms';
import { PageHeader, btn } from '@/components/ui';
import { formatDay, parseList } from '@/lib/format';
import { todayISO } from '@/lib/data';
import { emailEnabled } from '@/lib/config';
import { VerificationCard, type VerificationStatus } from './verification-card';
import { requireUser } from '@/lib/session';
import { ProfileForm } from './profile-form';

export const metadata: Metadata = { title: 'Your profile' };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  const { welcome } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Your profile"
        subtitle="What posters see when you send a proposal, and how we match you to work."
        actions={<Link href={`/lawyers/${u.id}`} className={btn('secondary', 'sm')}>View public profile</Link>}
      />
      {welcome && (
        <Alert tone="info" className="mb-6">
          Welcome to LexBridge. Add your admissions, practice areas and where you cover hearings, and we&rsquo;ll surface matching work on
          your dashboard.
        </Alert>
      )}
      <VerificationCard
        status={(u.verificationStatus as VerificationStatus) ?? 'none'}
        barState={u.barState}
        barNumber={u.barNumber}
        note={u.verificationNote}
        verifiedAt={u.verifiedAt ? formatDay(todayISO(u.verifiedAt), 'long') : null}
      />
      <ProfileForm
        initial={{
          firstName: u.firstName ?? '',
          lastName: u.lastName ?? '',
          headline: u.headline ?? '',
          firmName: u.firmName ?? '',
          city: u.city ?? '',
          phone: u.phone ?? '',
          barState: u.barState ?? '',
          barNumber: u.barNumber ?? '',
          barAdmissions: parseList(u.barAdmissions),
          practiceAreas: parseList(u.practiceAreas),
          yearsExperience: u.yearsExperience?.toString() ?? '',
          lawSchool: u.lawSchool ?? '',
          hourlyRate: u.hourlyRate ? String(Number(u.hourlyRate)) : '',
          bio: u.bio ?? '',
          coversHearings: Boolean(u.coversHearings),
          hearingStates: parseList(u.hearingStates),
          role: u.role === 'freelance' ? 'freelance' : 'hiring',
          emailNotifications: u.emailNotifications !== false,
          emailEnabled: emailEnabled(),
        }}
      />
    </div>
  );
}
