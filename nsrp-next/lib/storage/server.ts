import "server-only";

import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import { classifyStoragePath, type StorageVisibility } from "@/lib/storage/paths";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const SUPABASE_BUCKET = "nsrp-bucket";
let r2Client: S3Client | null = null;

function storageProvider(): "supabase" | "r2" {
  const provider = process.env.STORAGE_PROVIDER || "supabase";
  if (provider !== "supabase" && provider !== "r2") {
    throw new Error(`unsupported storage provider: ${provider}`);
  }
  return provider;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`missing storage environment variable: ${name}`);
  return value;
}

function getR2Client(): S3Client {
  r2Client ??= new S3Client({
    region: "auto",
    endpoint: requiredEnv("CLOUDFLARE_R2_ENDPOINT"),
    credentials: {
      accessKeyId: requiredEnv("CLOUDFLARE_R2_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("CLOUDFLARE_R2_SECRET_ACCESS_KEY"),
    },
  });
  return r2Client;
}

function r2Bucket(visibility: StorageVisibility): string {
  return requiredEnv(visibility === "public" ? "R2_PUBLIC_BUCKET" : "R2_PRIVATE_BUCKET");
}

function encodeObjectKey(filePath: string): string {
  return filePath.split("/").map(encodeURIComponent).join("/");
}

function supabaseCacheControl(value?: string): string | undefined {
  if (!value) return undefined;
  return value.match(/(?:^|,)\s*max-age=(\d+)/i)?.[1] ?? "0";
}

export function publicObjectUrl(filePath: string): string {
  if (classifyStoragePath(filePath) !== "public") {
    throw new Error(`private storage path has no public URL: ${filePath}`);
  }

  if (storageProvider() === "supabase") {
    return getSupabaseAdmin().storage.from(SUPABASE_BUCKET).getPublicUrl(filePath).data.publicUrl;
  }

  const baseUrl = requiredEnv("R2_PUBLIC_BASE_URL").replace(/\/+$/, "");
  return `${baseUrl}/${encodeObjectKey(filePath)}`;
}

export async function uploadStorageObject(
  filePath: string,
  body: Uint8Array,
  options: { contentType: string; cacheControl?: string },
): Promise<void> {
  const visibility = classifyStoragePath(filePath);
  if (storageProvider() === "supabase") {
    const { error } = await getSupabaseAdmin().storage.from(SUPABASE_BUCKET).upload(filePath, body, {
      contentType: options.contentType,
      cacheControl: supabaseCacheControl(options.cacheControl),
      upsert: false,
    });
    if (error) throw error;
    return;
  }

  await getR2Client().send(new PutObjectCommand({
    Bucket: r2Bucket(visibility),
    Key: filePath,
    Body: body,
    ContentType: options.contentType,
    CacheControl: options.cacheControl,
  }));
}

export async function deleteStorageObjects(filePaths: string[]): Promise<void> {
  if (filePaths.length === 0) return;
  if (storageProvider() === "supabase") {
    filePaths.forEach(classifyStoragePath);
    const { error } = await getSupabaseAdmin().storage.from(SUPABASE_BUCKET).remove(filePaths);
    if (error) throw error;
    return;
  }

  const grouped = new Map<StorageVisibility, string[]>();
  for (const filePath of filePaths) {
    const visibility = classifyStoragePath(filePath);
    grouped.set(visibility, [...(grouped.get(visibility) || []), filePath]);
  }
  for (const [visibility, paths] of grouped) {
    await getR2Client().send(new DeleteObjectsCommand({
      Bucket: r2Bucket(visibility),
      Delete: { Objects: paths.map((Key) => ({ Key })) },
    }));
  }
}

export async function downloadStorageObject(
  filePath: string,
): Promise<{ bytes: Uint8Array; contentType: string | null }> {
  const visibility = classifyStoragePath(filePath);
  if (storageProvider() === "supabase") {
    const { data, error } = await getSupabaseAdmin().storage.from(SUPABASE_BUCKET).download(filePath);
    if (error) throw error;
    return {
      bytes: new Uint8Array(await data.arrayBuffer()),
      contentType: data.type || null,
    };
  }

  const response = await getR2Client().send(new GetObjectCommand({
    Bucket: r2Bucket(visibility),
    Key: filePath,
  }));
  if (!response.Body) throw new Error(`storage object has no body: ${filePath}`);
  return {
    bytes: await response.Body.transformToByteArray(),
    contentType: response.ContentType || null,
  };
}
