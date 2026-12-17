import { promises as fs } from "node:fs"
import path from "node:path"
import { getPrisma } from "./db"

export type StorageDriver = "local" | "s3"

function getDriver(): StorageDriver {
  const driver = (process.env.STORAGE_DRIVER ?? "local").toLowerCase()
  return driver === "s3" ? "s3" : "local"
}

function getUploadDir(): string {
  return process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads")
}

function getPublicBase(): string {
  return (process.env.UPLOAD_PUBLIC_BASE ?? "/uploads").replace(/\/$/, "")
}

async function ensureUploadDir(): Promise<string> {
  const dir = getUploadDir()
  await fs.mkdir(dir, { recursive: true })
  return dir
}

async function uploadLocal(
  buffer: Buffer,
  filename: string,
  contentType: string,
): Promise<string> {
  const dir = await ensureUploadDir()
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_")
  const objectName = `${Date.now()}-${safeName}`
  const fullPath = path.join(dir, objectName)

  await fs.writeFile(fullPath, buffer)

  // Track for CMS media library cleanup
  const url = `${getPublicBase()}/${objectName}`
  await getPrisma().mediaFile.create({
    data: {
      url,
      name: filename,
      mimeType: contentType,
      size: buffer.length,
    },
  })

  return url
}

async function uploadS3(
  buffer: Buffer,
  filename: string,
  contentType: string,
): Promise<string> {
  const endpoint = process.env.S3_ENDPOINT
  const bucket = process.env.S3_BUCKET
  const accessKey = process.env.S3_ACCESS_KEY_ID
  const secretKey = process.env.S3_SECRET_ACCESS_KEY
  const region = process.env.S3_REGION ?? "auto"
  const publicBase = process.env.S3_PUBLIC_BASE_URL

  if (!endpoint || !bucket || !accessKey || !secretKey || !publicBase) {
    throw new Error(
      "S3 storage requires S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL",
    )
  }

  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_")
  const objectKey = `cms-media/${Date.now()}-${safeName}`

  // Lightweight S3 PutObject via fetch (AWS SigV4 would need SDK; use @aws-sdk when configured)
  const { S3Client, PutObjectCommand, DeleteObjectCommand } = await import(
    "@aws-sdk/client-s3"
  )

  const client = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: accessKey,
      secretAccessKey: secretKey,
    },
  })

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: buffer,
      ContentType: contentType,
      ACL: "public-read",
    }),
  )

  const url = `${publicBase.replace(/\/$/, "")}/${objectKey}`
  await getPrisma().mediaFile.create({
    data: {
      url,
      name: filename,
      mimeType: contentType,
      size: buffer.length,
    },
  })

  // Silence unused import warning for DeleteObjectCommand in this path
  void DeleteObjectCommand

  return url
}

export async function uploadMedia(
  buffer: Buffer,
  filename: string,
  contentType: string,
): Promise<string> {
  if (getDriver() === "s3") {
    return uploadS3(buffer, filename, contentType)
  }
  return uploadLocal(buffer, filename, contentType)
}

export async function deleteMediaFromUrl(url: string): Promise<void> {
  const driver = getDriver()

  if (driver === "local") {
    const base = getPublicBase()
    if (url.startsWith(base + "/") || url.startsWith(base)) {
      const relative = url.slice(base.length).replace(/^\//, "")
      const fullPath = path.join(getUploadDir(), relative)
      await fs.unlink(fullPath).catch(() => undefined)
    }
  } else {
    const endpoint = process.env.S3_ENDPOINT
    const bucket = process.env.S3_BUCKET
    const accessKey = process.env.S3_ACCESS_KEY_ID
    const secretKey = process.env.S3_SECRET_ACCESS_KEY
    const region = process.env.S3_REGION ?? "auto"
    const publicBase = (process.env.S3_PUBLIC_BASE_URL ?? "").replace(/\/$/, "")

    if (endpoint && bucket && accessKey && secretKey && url.startsWith(publicBase)) {
      const { S3Client, DeleteObjectCommand } = await import("@aws-sdk/client-s3")
      const objectKey = url.slice(publicBase.length).replace(/^\//, "")
      const client = new S3Client({
        region,
        endpoint,
        forcePathStyle: true,
        credentials: {
          accessKeyId: accessKey,
          secretAccessKey: secretKey,
        },
      })
      await client.send(
        new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }),
      )
    }
  }

  await getPrisma()
    .mediaFile.deleteMany({ where: { url } })
    .catch(() => undefined)
}

/** Resolve a local upload file path for the Next.js static route. */
export function resolveLocalUploadPath(relativePath: string): string | null {
  const normalized = path
    .normalize(relativePath)
    .replace(/^(\.\.(\/|\\|$))+/, "")
  if (normalized.includes("..")) return null
  return path.join(getUploadDir(), normalized)
}
