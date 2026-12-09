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

const openSourceWorkSchema = new Schema(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    skills: { type: [String], default: [] },
    budget: { type: Number, min: 0, default: null },
    currency: { type: String, enum: OPEN_SOURCE_CURRENCIES, default: "USD" },
    media: { type: [mediaSchema], default: [] },
  },
  { timestamps: true },
);

openSourceWorkSchema.index({ createdAt: -1 });
openSourceWorkSchema.index({ title: "text", description: "text", skills: "text" });

export type OpenSourceWorkAttributes = InferSchemaType<typeof openSourceWorkSchema>;
export type OpenSourceWorkDocument = HydratedDocument<OpenSourceWorkAttributes>;

export const OpenSourceWorkModel = model("OpenSourceWork", openSourceWorkSchema);
