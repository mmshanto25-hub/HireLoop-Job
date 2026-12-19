import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";
import { OPEN_SOURCE_CURRENCIES } from "@hireloop/shared";

const mediaSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    type: { type: String, enum: ["image", "video"], required: true },
  },
  { _id: false },
);

const permissionRequestSchema = new Schema(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, maxlength: 2000 },
    requestedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const openSourceWorkSchema = new Schema(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    collaboratorIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    workerId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    permissionRequests: { type: [permissionRequestSchema], default: [] },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    skills: { type: [String], default: [] },
    budget: { type: Number, min: 0, default: null },
    currency: { type: String, enum: OPEN_SOURCE_CURRENCIES, default: "USD" },
    status: {
      type: String,
      enum: ["published", "in_progress"],
      default: "published",
      required: true,
    },
    media: { type: [mediaSchema], default: [] },
  },
  { timestamps: true },
);

openSourceWorkSchema.index({ createdAt: -1 });
openSourceWorkSchema.index({ status: 1, createdAt: -1 });
openSourceWorkSchema.index({ collaboratorIds: 1, status: 1 });
openSourceWorkSchema.index({ workerId: 1, status: 1 });
openSourceWorkSchema.index({ "permissionRequests.requesterId": 1, status: 1 });
openSourceWorkSchema.index({ title: "text", description: "text", skills: "text" });

export type OpenSourceWorkAttributes = InferSchemaType<typeof openSourceWorkSchema>;
export type OpenSourceWorkDocument = HydratedDocument<OpenSourceWorkAttributes>;

export const OpenSourceWorkModel = model("OpenSourceWork", openSourceWorkSchema);
