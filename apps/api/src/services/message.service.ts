import { Types } from "mongoose";
import type { MessageConversationItem, MessageItem } from "@hireloop/shared";
import {
  DirectMessageModel,
  JobModel,
  MessageConversationModel,
  UserModel,
} from "../models/index.js";
import { AppError } from "../utils/AppError.js";

function assertObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id)) throw AppError.notFound();
}

export class MessageService {
  async listConversations(userId: string): Promise<MessageConversationItem[]> {
    const conversations = await MessageConversationModel.find({
      $or: [{ seekerId: userId }, { recruiterId: userId }],
    })
      .sort({ lastMessageAt: -1 })
      .lean();

    if (conversations.length === 0) return [];

    const conversationIds = conversations.map((item) => item._id);
    const jobIds = conversations.map((item) => item.jobId);
    const counterpartIds = conversations.map((item) =>
      String(item.seekerId) === userId ? item.recruiterId : item.seekerId,
    );
    const [jobs, users, unreadCounts] = await Promise.all([
      JobModel.find({ _id: { $in: jobIds } }).select("title slug").lean(),
      UserModel.find({ _id: { $in: counterpartIds } })
        .select("fullName avatarUrl")
        .lean(),
      DirectMessageModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        {
          $match: {
            conversationId: { $in: conversationIds },
            recipientId: new Types.ObjectId(userId),
            readAt: null,
          },
        },
        { $group: { _id: "$conversationId", count: { $sum: 1 } } },
      ]),
    ]);

    const jobMap = new Map(jobs.map((job) => [String(job._id), job]));
    const userMap = new Map(users.map((user) => [String(user._id), user]));
    const unreadMap = new Map(unreadCounts.map((item) => [String(item._id), item.count]));

    return conversations.map((conversation) => {
      const counterpartId =
        String(conversation.seekerId) === userId
          ? String(conversation.recruiterId)
          : String(conversation.seekerId);
      const counterpart = userMap.get(counterpartId);
      const job = jobMap.get(String(conversation.jobId));

      return {
        id: String(conversation._id),
        job: job
          ? { id: String(job._id), title: job.title, slug: job.slug }
          : null,
        counterpart: {
          id: counterpartId,
          fullName: counterpart?.fullName ?? "HireLoop member",
          avatarUrl: counterpart?.avatarUrl ?? null,
        },
        lastMessage: conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt.toISOString(),
        unreadCount: unreadMap.get(String(conversation._id)) ?? 0,
      };
    });
  }

  async startConversation(
    seekerId: string,
    jobId: string,
    message: string,
  ): Promise<{ conversationId: string }> {
    assertObjectId(jobId);
    const job = await JobModel.findOne({ _id: jobId, status: "active" });
    if (!job) throw AppError.notFound("Job not found");
    if (String(job.recruiterId) === seekerId) {
      throw AppError.badRequest("You cannot message yourself");
    }

    const now = new Date();
    const conversation = await MessageConversationModel.findOneAndUpdate(
      { jobId: job._id, seekerId },
      {
        $setOnInsert: { recruiterId: job.recruiterId },
        $set: { lastMessage: message, lastMessageAt: now },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    await DirectMessageModel.create({
      conversationId: conversation._id,
      senderId: seekerId,
      recipientId: job.recruiterId,
      message,
    });

    return { conversationId: String(conversation._id) };
  }

  async getMessages(userId: string, conversationId: string): Promise<MessageItem[]> {
    const conversation = await this.getParticipantConversation(userId, conversationId);
    const messages = await DirectMessageModel.find({ conversationId: conversation._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return messages.reverse().map((message) => ({
      id: String(message._id),
      conversationId: String(message.conversationId),
      senderId: String(message.senderId),
      message: message.message,
      createdAt: message.createdAt.toISOString(),
      isMine: String(message.senderId) === userId,
    }));
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    message: string,
  ): Promise<MessageItem> {
    const conversation = await this.getParticipantConversation(userId, conversationId);
    const recipientId =
      String(conversation.seekerId) === userId
        ? conversation.recruiterId
        : conversation.seekerId;
    const created = await DirectMessageModel.create({
      conversationId: conversation._id,
      senderId: userId,
      recipientId,
      message,
    });
    conversation.lastMessage = message;
    conversation.lastMessageAt = created.createdAt;
    await conversation.save();

    return {
      id: String(created._id),
      conversationId: String(conversation._id),
      senderId: userId,
      message: created.message,
      createdAt: created.createdAt.toISOString(),
      isMine: true,
    };
  }

  async markConversationRead(userId: string, conversationId: string): Promise<number> {
    const conversation = await this.getParticipantConversation(userId, conversationId);
    const result = await DirectMessageModel.updateMany(
      {
        conversationId: conversation._id,
        recipientId: userId,
        readAt: null,
      },
      { $set: { readAt: new Date() } },
    );
    return result.modifiedCount;
  }

  private async getParticipantConversation(userId: string, conversationId: string) {
    assertObjectId(conversationId);
    const conversation = await MessageConversationModel.findOne({
      _id: conversationId,
      $or: [{ seekerId: userId }, { recruiterId: userId }],
    });
    if (!conversation) throw AppError.notFound("Conversation not found");
    return conversation;
  }
}

export function createMessageService(): MessageService {
  return new MessageService();
}
