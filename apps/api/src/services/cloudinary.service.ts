import { cloudinary } from "../config/cloudinary.js";
import { Application as ApplicationModel } from "../models/Application.js";
import { UserModel } from "../models/User.js";
import { CompanyModel } from "../models/Company.js";
import { SeekerProfileModel } from "../models/SeekerProfile.js";
import { AppError } from "../utils/AppError.js";
import type { Express } from "express";

/**
 * Extracts the public_id from a Cloudinary URL.
 * Example: https://res.cloudinary.com/cloudname/image/upload/v12345/hireloop/avatars/abc.jpg
 * Returns: hireloop/avatars/abc
 */
export function extractCloudinaryPublicId(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  if (!url.includes("cloudinary.com")) return null;

  const cleanUrl = url.split("?")[0]?.split("#")[0] ?? "";
  const match = cleanUrl.match(/\/upload\/(?:v\d+\/)?(.+)$/);
  if (!match || !match[1]) return null;

  const withExt = match[1];
  const lastDot = withExt.lastIndexOf(".");
  if (lastDot > 0) {
    return withExt.substring(0, lastDot);
  }
  return withExt;
}

export function uploadOpenSourceWorkMedia(
  file: Express.Multer.File,
  folder: string,
): Promise<{ url: string; publicId: string; type: "image" | "video" }> {
  return new Promise((resolve, reject) => {
    const type = file.mimetype.startsWith("video/") ? "video" : "image";
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto", unique_filename: true },
      (error, result) => {
        if (error) {
          reject(AppError.badRequest("Media upload failed"));
          return;
        }
        if (!result?.secure_url || !result.public_id) {
          reject(AppError.badRequest("Cloudinary did not return a valid media file"));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id, type });
      },
    );
    stream.end(file.buffer);
  });
}

/**
 * Deletes a file from Cloudinary given its URL or public_id.
 */
export async function deleteFromCloudinary(
  urlOrPublicId?: string | null,
  resourceType: "image" | "video" | "raw" | "auto" = "image",
): Promise<void> {
  if (!urlOrPublicId) return;
  try {
    const publicId = urlOrPublicId.includes("cloudinary.com")
      ? extractCloudinaryPublicId(urlOrPublicId)
      : urlOrPublicId;

    if (publicId) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    }
  } catch (err) {
    // Log failure but don't break the caller flow
    console.error("Cloudinary file deletion failed:", err);
  }
}

/**
 * 1. Upload Avatar:
 * Deletes old avatar from Cloudinary if exists, and updates User.avatarUrl.
 */
export async function saveUserAvatar(userId: string, newAvatarUrl: string): Promise<string> {
  const user = await UserModel.findById(userId);
  if (!user) throw AppError.unauthenticated();

  // If old avatar was in Cloudinary, delete it
  if (user.avatarUrl && user.avatarUrl !== newAvatarUrl) {
    await deleteFromCloudinary(user.avatarUrl, "image");
  }

  user.avatarUrl = newAvatarUrl;
  await user.save();

  return newAvatarUrl;
}

/**
 * 2. Upload Resume:
 * Keeps old resumes that are still referenced by applications.
 */
export async function saveUserResume(
  userId: string,
  newResumeUrl: string,
  originalFileName?: string,
): Promise<string> {
  const user = await UserModel.findById(userId);
  if (!user) throw AppError.unauthenticated();

  if (
    user.resumeUrl &&
    user.resumeUrl !== newResumeUrl &&
    user.resumeUrl.includes("cloudinary.com")
  ) {
    const isUsedByApplication = await ApplicationModel.exists({
      resumeObjectKey: user.resumeUrl,
    });
    if (!isUsedByApplication) {
      await deleteFromCloudinary(user.resumeUrl, "raw");
    }
  }

  user.resumeUrl = newResumeUrl;
  await user.save();

  // Also sync with seeker profile if user is a seeker
  const seeker = await SeekerProfileModel.findOne({ userId });
  if (seeker) {
    seeker.resumeObjectKey = newResumeUrl;
    if (originalFileName) seeker.resumeFileName = originalFileName;
    await seeker.save();
  }

  return newResumeUrl;
}

/**
 * 3. Upload Logo:
 * Deletes old logo from Cloudinary if exists, and updates Company.logoUrl.
 */
export async function saveCompanyLogo(
  ownerIdOrCompanyId: string,
  newLogoUrl: string,
): Promise<{ companyId: string; logoUrl: string }> {
  // Find by ownerId first, or by direct _id
  let company = await CompanyModel.findOne({ ownerId: ownerIdOrCompanyId });
  if (!company) {
    company = await CompanyModel.findById(ownerIdOrCompanyId);
  }

  if (!company) {
    throw AppError.notFound("Company profile not found for this user");
  }

  // If old logo was in Cloudinary, delete it
  if (company.logoUrl && company.logoUrl !== newLogoUrl) {
    await deleteFromCloudinary(company.logoUrl, "image");
  }

  company.logoUrl = newLogoUrl;
  await company.save();

  return { companyId: String(company._id), logoUrl: newLogoUrl };
}
