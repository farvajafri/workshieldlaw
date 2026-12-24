import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { attachments, fileBlobs } from '@/lib/schema';
import { canAccessFile } from '@/lib/files';
import { getSession } from '@/lib/session';
import { MAX_BYTES, contentDisposition, opensInline, presignDownload } from '@/lib/storage';

type Ctx = { params: Promise<{ id: string }> };

async function load(ctx: Ctx) {
  const { id } = await ctx.params;
  const [a] = await db.select().from(attachments).where(eq(attachments.id, id));
  return a ?? null;
}

const notFound = () => new Response('Not found', { status: 404 });

/** Download. Everyone, including the uploader, goes through the access check. */
export async function GET(request: Request, ctx: Ctx) {
  const session = await getSession();
  if (!session) return new Response('Sign in to download files', { status: 401 });
  const a = await load(ctx);
  if (!a || !(await canAccessFile(a, session.user.id))) return notFound();

  const inline = opensInline(a.contentType) && new URL(request.url).searchParams.get('download') !== '1';
  if (a.storage === 's3') {
    const url = await presignDownload(a.storageKey, a.name, a.contentType, inline);
    return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'private, no-store' } });
  }
  const [blob] = await db.select({ data: fileBlobs.data }).from(fileBlobs).where(eq(fileBlobs.attachmentId, a.id));
  if (!blob) return notFound();
  const headers: Record<string, string> = {
    'Content-Type': a.contentType,
    'Content-Length': String(blob.data.length),
    'Content-Disposition': contentDisposition(a.name, inline),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  };
  // Keep anything opened in the browser from running script on this origin.
  // (Chrome's PDF viewer does not load under a sandbox policy, so PDFs skip it.)
  if (a.contentType !== 'application/pdf') headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self'; sandbox";
  return new Response(new Uint8Array(blob.data), { headers });
}

/** Upload target when files are stored in Postgres. */
export async function PUT(request: Request, ctx: Ctx) {
  const session = await getSession();
  if (!session) return new Response('Unauthorized', { status: 401 });
  const a = await load(ctx);
  if (!a || a.uploaderId !== session.user.id || a.status !== 'pending' || a.storage !== 'db') return notFound();

  const limit = MAX_BYTES.db;
  if (Number(request.headers.get('content-length') ?? 0) > limit) return new Response('File too large', { status: 413 });
  if (!request.body) return new Response('Empty body', { status: 400 });

  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return new Response('File too large', { status: 413 });
    }
    chunks.push(value);
  }
  if (total === 0) return new Response('Empty body', { status: 400 });

  const data = Buffer.concat(chunks);
  await db
    .insert(fileBlobs)
    .values({ attachmentId: a.id, data })
    .onConflictDoUpdate({ target: fileBlobs.attachmentId, set: { data } });
  return new Response(null, { status: 204 });
}
