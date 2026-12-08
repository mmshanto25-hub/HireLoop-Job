import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

const directMessageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "MessageConversation",
      required: true,
      index: true,
    },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

directMessageSchema.index({ conversationId: 1, createdAt: -1 });
directMessageSchema.index({ recipientId: 1, readAt: 1 });

export type DirectMessageAttributes = InferSchemaType<typeof directMessageSchema>;
export type DirectMessageDocument = HydratedDocument<DirectMessageAttributes>;

export const DirectMessageModel = model("DirectMessage", directMessageSchema);
