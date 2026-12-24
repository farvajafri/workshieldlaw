import 'server-only';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { db } from './db';
import { applications, attachments, projects, user, type Attachment, type Project } from './schema';

export type FileRow = Pick<Attachment, 'id' | 'name' | 'size' | 'contentType' | 'kind' | 'scope' | 'uploaderId' | 'messageId' | 'createdAt'> & {
  uploaderName: string;
};

const fileCols = {
  id: attachments.id,
  name: attachments.name,
  size: attachments.size,
  contentType: attachments.contentType,
  kind: attachments.kind,
  scope: attachments.scope,
  uploaderId: attachments.uploaderId,
  messageId: attachments.messageId,
  createdAt: attachments.createdAt,
  uploaderName: user.name,
};

/** Who may download a file. The poster sees everything on their posting. */
export async function canAccessFile(a: Attachment, userId: string, project?: Project | null): Promise<boolean> {
  if (a.status !== 'ready') return a.uploaderId === userId;
  const p = project ?? (await db.select().from(projects).where(eq(projects.id, a.projectId)))[0];
  if (!p) return false;
  if (p.clientId === userId) return true;
  if (a.scope === 'private') return p.hiredId === userId;
  if (a.scope === 'thread') return a.attorneyId === userId;
  // public: anyone who can see the posting
  if (p.hiredId === userId || p.status === 'open') return true;
  const [mine] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.projectId, p.id), eq(applications.freelancerId, userId), ne(applications.status, 'withdrawn')));
  return Boolean(mine);
}

/** Posting documents and work product for an engagement page. */
export async function listProjectFiles(projectId: string): Promise<FileRow[]> {
  return db
    .select(fileCols)
    .from(attachments)
    .innerJoin(user, eq(user.id, attachments.uploaderId))
    .where(and(eq(attachments.projectId, projectId), eq(attachments.status, 'ready'), inArray(attachments.kind, ['posting', 'delivery'])))
    .orderBy(asc(attachments.createdAt));
}

export async function listMessageFiles(messageIds: string[]): Promise<Map<string, FileRow[]>> {
  const out = new Map<string, FileRow[]>();
  if (!messageIds.length) return out;
  const rows = await db
    .select(fileCols)
    .from(attachments)
    .innerJoin(user, eq(user.id, attachments.uploaderId))
    .where(and(inArray(attachments.messageId, messageIds), eq(attachments.status, 'ready')))
    .orderBy(asc(attachments.createdAt));
  for (const r of rows) {
    const list = out.get(r.messageId!) ?? [];
    list.push(r);
    out.set(r.messageId!, list);
  }
  return out;
}
