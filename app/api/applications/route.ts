import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { applications } from '@/lib/schema';
import { getSession } from '@/lib/auth';
import { sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get('project_id');
  const mine = searchParams.get('mine') === '1';

  const result = await db.execute(sql`
    SELECT a.*,
      u.first_name, u.last_name, u.bar_state, u.law_school, u.years_experience, u.bio,
      p.title as project_title, p.practice_area, p.deadline, p.budget
    FROM lb_applications a
    JOIN lb_user u ON u.id = a.freelancer_id
    JOIN lb_projects p ON p.id = a.project_id
    WHERE 1=1
    ${projectId ? sql`AND a.project_id = ${projectId}` : sql``}
    ${mine ? sql`AND a.freelancer_id = ${session.user.id}` : sql``}
    ORDER BY a.created_at DESC
  `);

  return NextResponse.json(Array.from(result as any));
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { projectId, coverLetter, proposedRate, rateType } = body;

  if (!projectId) return NextResponse.json({ error: 'projectId required' }, { status: 400 });

  // Prevent duplicate applications
  const existingRows = await db.execute(sql`
    SELECT id FROM lb_applications WHERE project_id = ${projectId} AND freelancer_id = ${session.user.id}
  `);
  if ((Array.from(existingRows as any) as any[]).length > 0) {
    return NextResponse.json({ error: 'You already applied to this project' }, { status: 409 });
  }

  const id = uuid();
  await db.insert(applications).values({
    id,
    projectId,
    freelancerId: session.user.id,
    coverLetter: coverLetter || null,
    proposedRate: proposedRate ? String(proposedRate) : null,
    rateType: rateType || 'flat',
    status: 'pending',
  });

  // Increment applicant count
  await db.execute(sql`
    UPDATE lb_projects SET applicant_count = applicant_count + 1, updated_at = NOW()
    WHERE id = ${projectId}
  `);

  const rows = await db.execute(sql`SELECT * FROM lb_applications WHERE id = ${id}`);
  const row = (Array.from(rows as any) as any[])[0];
  return NextResponse.json(row, { status: 201 });
}
