import multer from "multer";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      callback(AppError.badRequest("Only supported image and video files can be uploaded"));
      return;
    }
    callback(null, true);
  },
});

export function openSourceWorkUpload(req: Request, res: Response, next: NextFunction): void {
  upload.array("media", 6)(req, res, (error: unknown) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        next(AppError.badRequest("Each media file must be 50 MB or smaller"));
        return;
      }
      if (error instanceof multer.MulterError && error.code === "LIMIT_UNEXPECTED_FILE") {
        next(
          AppError.badRequest(
            error.field === "media"
              ? "You can upload up to 6 media files"
              : "Unexpected upload field",
          ),
        );
        return;
      }
      next(error);
      return;
    }
    next();
  });
}
