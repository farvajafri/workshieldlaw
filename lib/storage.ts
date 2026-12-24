import 'server-only';
import { AwsClient } from 'aws4fetch';

// File bytes go to S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2,
// MinIO…) when S3_BUCKET and keys are set. Uploads and downloads then go
// straight between the browser and the bucket through short-lived signed URLs.
// Without it, bytes are stored in Postgres (lb_file_blobs) and served by the app,
// which caps files at 4 MB (the request size limit on serverless hosts).

export type StorageDriver = 's3' | 'db';

export function storageDriver(): StorageDriver {
  const e = process.env;
  return e.S3_BUCKET && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY ? 's3' : 'db';
}

export const MAX_BYTES: Record<StorageDriver, number> = { s3: 25 * 1024 * 1024, db: 4 * 1024 * 1024 };

// Extension → content type. The browser's claimed type is ignored.
const TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  wpd: 'application/vnd.wordperfect',
  rtf: 'application/rtf',
  txt: 'text/plain; charset=utf-8',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  msg: 'application/vnd.ms-outlook',
  eml: 'message/rfc822',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  zip: 'application/zip',
};
export const ACCEPT = Object.keys(TYPES).map((e) => `.${e}`).join(',');

export function contentTypeFor(name: string): string | null {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  return name.includes('.') ? (TYPES[ext] ?? null) : null;
}

/** PDFs and common images open in the browser; everything else downloads. */
export function opensInline(contentType: string) {
  return contentType === 'application/pdf' || /^image\/(png|jpeg|gif|webp)$/.test(contentType);
}

export function contentDisposition(name: string, inline: boolean) {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export function cleanFileName(name: string) {
  const base = name.split(/[\\/]/).pop() ?? 'file';
  return base.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 180) || 'file';
}

// ─── S3 ──────────────────────────────────────────────────────────────────────
function s3() {
  const e = process.env;
  const region = e.S3_REGION || (e.S3_ENDPOINT ? 'auto' : 'us-east-1');
  const client = new AwsClient({
    accessKeyId: e.S3_ACCESS_KEY_ID!,
    secretAccessKey: e.S3_SECRET_ACCESS_KEY!,
    service: 's3',
    region,
  });
  const bucket = e.S3_BUCKET!;
  const objectUrl = (key: string) => {
    const path = key.split('/').map(encodeURIComponent).join('/');
    return e.S3_ENDPOINT
      ? `${e.S3_ENDPOINT.replace(/\/+$/, '')}/${bucket}/${path}` // path style: R2, MinIO, B2
      : `https://${bucket}.s3.${region}.amazonaws.com/${path}`;
  };
  return { client, objectUrl };
}

async function presign(method: 'PUT' | 'GET', key: string, expiresSec: number, query: Record<string, string> = {}) {
  const { client, objectUrl } = s3();
  const url = new URL(objectUrl(key));
  url.searchParams.set('X-Amz-Expires', String(expiresSec));
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const signed = await client.sign(url.toString(), { method, aws: { signQuery: true } });
  return signed.url;
}

export function presignUpload(key: string) {
  return presign('PUT', key, 10 * 60);
}

export function presignDownload(key: string, name: string, contentType: string, inline: boolean) {
  return presign('GET', key, 5 * 60, {
    'response-content-disposition': contentDisposition(name, inline),
    'response-content-type': contentType,
  });
}

/** Size of an uploaded object, or null if it is not there. */
export async function headObject(key: string): Promise<number | null> {
  const { client, objectUrl } = s3();
  const res = await client.fetch(objectUrl(key), { method: 'HEAD' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`S3 HEAD ${res.status}`);
  return Number(res.headers.get('content-length') ?? 0);
}

export async function deleteObject(key: string) {
  const { client, objectUrl } = s3();
  const res = await client.fetch(objectUrl(key), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) throw new Error(`S3 DELETE ${res.status}`);
}

export function uploadLimits() {
  return { maxBytes: MAX_BYTES[storageDriver()], accept: ACCEPT };
}
