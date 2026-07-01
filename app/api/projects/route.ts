import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { projects } from '@/lib/schema';
import { getSession } from '@/lib/auth';
import { sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const practiceArea = searchParams.get('practice_area') || '';
  const projectType = searchParams.get('project_type') || '';
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');
  const myProjects = searchParams.get('mine') === '1';

  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const result = await db.execute(sql`
    SELECT p.*, u.first_name, u.last_name, u.firm_name
    FROM lb_projects p
    JOIN lb_user u ON u.id = p.client_id
    WHERE 1=1
    ${status !== null && status !== '' ? sql`AND p.status = ${status}` : sql``}
    ${myProjects ? sql`AND p.client_id = ${session.user.id}` : sql``}
    ${practiceArea ? sql`AND p.practice_area = ${practiceArea}` : sql``}
    ${projectType ? sql`AND p.project_type = ${projectType}` : sql``}
    ${search ? sql`AND (p.title ILIKE ${`%${search}%`} OR p.description ILIKE ${`%${search}%`})` : sql``}
    ORDER BY p.created_at DESC
  `);

  return NextResponse.json(Array.from(result as any));
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { title, description, practiceArea, projectType, deadline, budget, budgetType, notes } = body;

  if (!title || !description || !practiceArea || !projectType) {
    return NextResponse.json({ error: 'title, description, practiceArea, and projectType are required' }, { status: 400 });
  }

  const id = uuid();
  await db.insert(projects).values({
    id,
    clientId: session.user.id,
    title,
    description,
    practiceArea,
    projectType,
    deadline: deadline || null,
    budget: budget ? String(budget) : null,
    budgetType: budgetType || 'flat',
    notes: notes || null,
    status: 'open',
  });

  const rows = await db.execute(sql`SELECT * FROM lb_projects WHERE id = ${id}`);
  const row = (Array.from(rows as any) as any[])[0];
  return NextResponse.json(row, { status: 201 });
}
