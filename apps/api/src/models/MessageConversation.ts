import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

const messageConversationSchema = new Schema(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    seekerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    recruiterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lastMessage: { type: String, required: true, maxlength: 2000 },
    lastMessageAt: { type: Date, required: true },
  },
  { timestamps: true },
);

messageConversationSchema.index({ jobId: 1, seekerId: 1 }, { unique: true });
messageConversationSchema.index({ seekerId: 1, lastMessageAt: -1 });
messageConversationSchema.index({ recruiterId: 1, lastMessageAt: -1 });

export type MessageConversationAttributes = InferSchemaType<typeof messageConversationSchema>;
export type MessageConversationDocument = HydratedDocument<MessageConversationAttributes>;

export const MessageConversationModel = model(
  "MessageConversation",
  messageConversationSchema,
);
