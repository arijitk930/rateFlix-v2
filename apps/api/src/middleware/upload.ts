import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES } from "@rateflix/shared";
import createError from "http-errors";
import multer from "multer";

const allowed = new Set<string>(AVATAR_MIME_TYPES);

/**
 * Single image upload held in memory (never written to disk) and streamed on
 * to Cloudinary. The MIME check is a fast first filter; Cloudinary verifies the
 * actual file contents.
 */
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: AVATAR_MAX_BYTES, files: 1, fields: 0 },
  fileFilter: (_req, file, cb) => {
    if (allowed.has(file.mimetype)) return cb(null, true);
    cb(createError(415, "Upload a JPG, PNG or WebP image"));
  },
}).single("avatar");
