import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

const genericConversationSchema = new Schema(
  {
    type: { type: String, enum: ["support", "open_source_work"], required: true },
    workId: { type: Schema.Types.ObjectId, ref: "OpenSourceWork", default: null },
    participantA: { type: Schema.Types.ObjectId, ref: "User", required: true },
    participantB: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lastMessage: { type: String, required: true, maxlength: 2000 },
    lastMessageAt: { type: Date, required: true },
  },
  { timestamps: true },
);

genericConversationSchema.index(
  { type: 1, workId: 1, participantA: 1, participantB: 1 },
  { unique: true },
);
genericConversationSchema.index({ participantA: 1, lastMessageAt: -1 });
genericConversationSchema.index({ participantB: 1, lastMessageAt: -1 });

export type GenericConversationAttributes = InferSchemaType<typeof genericConversationSchema>;
export type GenericConversationDocument = HydratedDocument<GenericConversationAttributes>;

export const GenericConversationModel = model("GenericConversation", genericConversationSchema);
