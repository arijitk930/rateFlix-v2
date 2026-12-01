import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "../config/env";

/** The SDK reads CLOUDINARY_URL from the environment. */
export const isCloudinaryConfigured = Boolean(env.CLOUDINARY_URL);

if (isCloudinaryConfigured) cloudinary.config({ secure: true });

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
