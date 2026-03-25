import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/** Public URL if `R2_PUBLIC_BASE_URL` is set; otherwise a presigned GET URL. */
export async function putObjectAndGetDownloadUrl(
  s3: S3Client,
  bucket: string,
  key: string,
  body: string | Buffer | Uint8Array,
  contentType: string
): Promise<string> {
  const buf =
    typeof body === "string"
      ? Buffer.from(body, "utf8")
      : Buffer.from(body);

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buf,
      ContentType: contentType,
    })
  );

  const publicBase = process.env.R2_PUBLIC_BASE_URL?.trim();
  if (publicBase) {
    const origin = publicBase.replace(/\/$/, "");
    const path = key
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
    return `${origin}/${path}`;
  }

  const expiresIn = Math.min(
    Math.max(60, Number(process.env.R2_PRESIGNED_EXPIRES_SECONDS || "604800")),
    604800
  );
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn }
  );
}
