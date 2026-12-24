'use server';

import { and, eq, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { v4 as uuid } from 'uuid';
import { db } from '@/lib/db';
import { attachments, fileBlobs, projects } from '@/lib/schema';
import { canUseThread } from '@/lib/data';
import { getCurrentUser } from '@/lib/session';
import { formatBytes } from '@/lib/format';
import {
  MAX_BYTES,
  cleanFileName,
  contentTypeFor,
  deleteObject,
  headObject,
  presignUpload,
  storageDriver,
} from '@/lib/storage';

export type UploadKind = 'posting' | 'delivery' | 'message';
export type StartUpload =
  | { error: string }
  | { id: string; url: string; headers: Record<string, string> };

const MAX_FILES_PER_PROJECT = 200;
const ACTIVE = ['in_progress', 'matched', 'delivered'];

/**
 * Checks the user may add this file, records it as pending and returns where to
 * PUT the bytes: a signed S3 URL, or this app's /api/files/[id] route.
 */
export async function startUpload(input: {
  projectId: string;
  kind: UploadKind;
  confidential?: boolean;
  attorneyId?: string;
  name: string;
  size: number;
}): Promise<StartUpload> {
  const u = await getCurrentUser();
  if (!u) return { error: 'Sign in again to upload files.' };
  const [p] = await db.select().from(projects).where(eq(projects.id, String(input.projectId)));
  if (!p) return { error: 'This opportunity no longer exists.' };

  const name = cleanFileName(String(input.name ?? ''));
  const size = Number(input.size);
  const contentType = contentTypeFor(name);
  const driver = storageDriver();
  if (!contentType) return { error: `${name}: this file type isn’t supported. Use PDF, Word, WordPerfect, Excel, images, email or ZIP files.` };
  if (!Number.isInteger(size) || size <= 0) return { error: `${name} is empty.` };
  if (size > MAX_BYTES[driver]) return { error: `${name} is ${formatBytes(size)}. Files can be up to ${formatBytes(MAX_BYTES[driver])}.` };

  let scope: 'public' | 'private' | 'thread';
  let attorneyId: string | null = null;
  if (input.kind === 'posting') {
    if (p.clientId !== u.id) return { error: 'Only the poster can add documents to a posting.' };
    if (['completed', 'cancelled'].includes(p.status ?? '')) return { error: 'This posting is closed.' };
    scope = input.confidential ? 'private' : 'public';
  } else if (input.kind === 'delivery') {
    if (p.hiredId !== u.id) return { error: 'Only the hired attorney can upload work product.' };
    if (!ACTIVE.includes(p.status ?? '')) return { error: 'This engagement is closed.' };
    scope = 'private';
  } else if (input.kind === 'message') {
    attorneyId = String(input.attorneyId ?? '');
    if (!(await canUseThread(p, attorneyId, u.id))) return { error: 'You can’t send files in this conversation.' };
    scope = 'thread';
  } else {
    return { error: 'Unknown upload.' };
  }

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(attachments)
    .where(eq(attachments.projectId, p.id));
  if (n >= MAX_FILES_PER_PROJECT) return { error: 'This engagement has reached its file limit.' };

  const id = uuid();
  const storageKey = `projects/${p.id}/${id}`;
  await db.insert(attachments).values({
    id,
    projectId: p.id,
    uploaderId: u.id,
    kind: input.kind,
    scope,
    attorneyId,
    name,
    size,
    contentType,
    storage: driver,
    storageKey,
    status: 'pending',
  });
  if (driver === 's3') return { id, url: await presignUpload(storageKey), headers: {} };
  return { id, url: `/api/files/${id}`, headers: { 'Content-Type': 'application/octet-stream' } };
}

/** Confirms the bytes arrived and makes the file visible. */
export async function finishUpload(id: string, opts: { refresh?: boolean } = {}): Promise<{ error?: string; ok?: boolean }> {
  const u = await getCurrentUser();
  if (!u) return { error: 'Sign in again to upload files.' };
  const [a] = await db.select().from(attachments).where(eq(attachments.id, String(id)));
  if (!a || a.uploaderId !== u.id) return { error: 'Upload not found.' };
  if (a.status === 'ready') return { ok: true };

  let size: number | null;
  if (a.storage === 's3') {
    size = await headObject(a.storageKey);
  } else {
    const [b] = await db
      .select({ n: sql<number>`octet_length(${fileBlobs.data})`.mapWith(Number) })
      .from(fileBlobs)
      .where(eq(fileBlobs.attachmentId, a.id));
    size = b?.n ?? null;
  }
  if (size === null) return { error: `${a.name} didn’t finish uploading. Try again.` };
  if (size > MAX_BYTES[a.storage as 's3' | 'db']) {
    if (a.storage === 's3') await deleteObject(a.storageKey).catch(() => {});
    await db.delete(attachments).where(eq(attachments.id, a.id));
    return { error: `${a.name} is larger than the upload limit.` };
  }
  await db.update(attachments).set({ status: 'ready', size }).where(and(eq(attachments.id, a.id), eq(attachments.status, 'pending')));
  if (opts.refresh !== false) refresh();
  return { ok: true };
}

/** Uploaders can remove their files, except ones already sent in a message. */
export async function deleteAttachment(fd: FormData) {
  const u = await getCurrentUser();
  if (!u) return;
  const [a] = await db.select().from(attachments).where(eq(attachments.id, String(fd.get('id') ?? '')));
  if (!a || a.uploaderId !== u.id || a.messageId) return;
  if (a.storage === 's3') await deleteObject(a.storageKey).catch((e) => console.error('S3 delete failed', e));
  await db.delete(attachments).where(eq(attachments.id, a.id));
  refresh();
}
