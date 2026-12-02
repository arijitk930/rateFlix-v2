import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "../config/env";

/**
 * Credentials come from our validated CLOUDINARY_URL (cloudinary://key:secret@cloud),
 * passed to the SDK explicitly. The SDK would otherwise read process.env when it is
 * imported, which can happen before .env has been loaded.
 */
function readCredentials(url: string | undefined) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const credentials = {
      cloud_name: parsed.hostname,
      api_key: decodeURIComponent(parsed.username),
      api_secret: decodeURIComponent(parsed.password),
    };
    if (
      parsed.protocol === "cloudinary:" &&
      credentials.cloud_name &&
      credentials.api_key &&
      credentials.api_secret
    ) {
      return credentials;
    }
  } catch {
    // fall through to the warning below
  }
  console.warn(
    "CLOUDINARY_URL is set but malformed; expected cloudinary://<key>:<secret>@<cloud_name>",
  );
  return null;
}

const credentials = readCredentials(env.CLOUDINARY_URL);

export const isCloudinaryConfigured = credentials !== null;

if (credentials) cloudinary.config({ ...credentials, secure: true });

const FOLDER = `rateflix/${env.NODE_ENV}/avatars`;

export interface UploadedImage {
  url: string;
  publicId: string;
}

/**
 * Upload an avatar straight from memory. Cloudinary crops it to a 512×512
 * square centred on the face; delivery uses automatic format and quality.
 */
export function uploadAvatar(buffer: Buffer, userId: string): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: FOLDER,
        public_id: `${userId}-${Date.now()}`,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 512, height: 512, crop: "fill", gravity: "face" }],
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) return reject(error ?? new Error("Cloudinary upload failed"));
        resolve({
          publicId: result.public_id,
          url: cloudinary.url(result.public_id, {
            secure: true,
            version: result.version,
            fetch_format: "auto",
            quality: "auto",
          }),
        });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId, { invalidate: true });
}
