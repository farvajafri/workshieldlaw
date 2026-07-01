import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { sql } from 'drizzle-orm';

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await db.execute(sql`
    SELECT p.*, u.first_name, u.last_name, u.firm_name, u.email as client_email
    FROM lb_projects p
    JOIN lb_user u ON u.id = p.client_id
    WHERE p.id = ${id}
  `);
  const row = (Array.from(rows as any) as any[])[0];
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(row);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const session = await getSession(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const projectRows = await db.execute(sql`SELECT * FROM lb_projects WHERE id = ${id}`);
  const project = (Array.from(projectRows as any) as any[])[0];
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (project.client_id !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const allowed = ['title', 'description', 'deadline', 'budget', 'status', 'notes'];
  const updates: Record<string, any> = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));

  if (Object.keys(updates).length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

  await db.execute(sql`
    UPDATE lb_projects SET
      title = COALESCE(${updates.title ?? null}, title),
      description = COALESCE(${updates.description ?? null}, description),
      deadline = COALESCE(${updates.deadline ?? null}, deadline),
      budget = COALESCE(${updates.budget ?? null}, budget),
      status = COALESCE(${updates.status ?? null}, status),
      notes = COALESCE(${updates.notes ?? null}, notes),
      updated_at = NOW()
    WHERE id = ${id}
  `);

  const updatedRows = await db.execute(sql`SELECT * FROM lb_projects WHERE id = ${id}`);
  const updated = (Array.from(updatedRows as any) as any[])[0];
  return NextResponse.json(updated);
}
