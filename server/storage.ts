/**
 * Local filesystem storage for AgroIntel.
 * Files are written under <project-root>/uploads and served from /local-storage/.
 * No Manus Forge credentials or external object-storage account is required.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");

function normalizeKey(relKey: string): string {
  const normalized = relKey.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normalized.split("/");
  if (!normalized || segments.some((part) => !part || part === "." || part === "..")) {
    throw new Error("Invalid storage key");
  }
  return segments.join("/");
}

function appendUniqueSuffix(key: string): string {
  const extension = path.posix.extname(key);
  const base = extension ? key.slice(0, -extension.length) : key;
  return `${base}_${randomUUID().replace(/-/g, "").slice(0, 10)}${extension}`;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  _contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const key = appendUniqueSuffix(normalizeKey(relKey));
  const destination = path.resolve(UPLOAD_ROOT, ...key.split("/"));
  if (!destination.startsWith(`${UPLOAD_ROOT}${path.sep}`)) {
    throw new Error("Invalid storage destination");
  }
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, data);
  return { key, url: `/local-storage/${key.split("/").map(encodeURIComponent).join("/")}` };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  return { key, url: `/local-storage/${key.split("/").map(encodeURIComponent).join("/")}` };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  // Local demo storage uses a stable local URL rather than expiring signed URLs.
  return (await storageGet(relKey)).url;
}
