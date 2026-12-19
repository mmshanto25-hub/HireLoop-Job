import { Types } from "mongoose";
import type { MessageConversationItem, MessageItem } from "@hireloop/shared";
import {
  DirectMessageModel,
  GenericConversationModel,
  JobModel,
  MessageConversationModel,
  OpenSourceWorkModel,
  UserModel,
  UserRoleModel,
} from "../models/index.js";
import { AppError } from "../utils/AppError.js";

function assertObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id)) throw AppError.notFound();
}

export class MessageService {
  async listConversations(userId: string): Promise<MessageConversationItem[]> {
    const adminRoles = await UserRoleModel.find({ role: "admin" }).select("userId").lean();
    const supportAdmin = adminRoles.find((row) => String(row.userId) !== userId);
    if (supportAdmin) {
      await this.findOrCreateGenericConversation(userId, String(supportAdmin.userId), "support");
    }

    const conversations = await MessageConversationModel.find({
      $or: [{ seekerId: userId }, { recruiterId: userId }],
    })
      .sort({ lastMessageAt: -1 })
      .lean();
    const genericConversations = await GenericConversationModel.find({
      $or: [{ participantA: userId }, { participantB: userId }],
    })
      .sort({ lastMessageAt: -1 })
      .lean();
    const conversationIds = conversations.map((item) => item._id);
    const genericConversationIds = genericConversations.map((item) => item._id);
    const jobIds = conversations.map((item) => item.jobId);
    const genericWorkIds = genericConversations
      .filter((item) => item.type === "open_source_work" && item.workId)
      .map((item) => item.workId);
    const counterpartIds = [
      ...conversations.map((item) =>
        String(item.seekerId) === userId ? item.recruiterId : item.seekerId,
      ),
      ...genericConversations.map((item) =>
        String(item.participantA) === userId ? item.participantB : item.participantA,
      ),
    ];
    const [jobs, works, users, unreadCounts] = await Promise.all([
      JobModel.find({ _id: { $in: jobIds } })
        .select("title slug")
        .lean(),
      OpenSourceWorkModel.find({ _id: { $in: genericWorkIds } })
        .select("title")
        .lean(),
      UserModel.find({ _id: { $in: counterpartIds } })
        .select("fullName avatarUrl")
        .lean(),
      DirectMessageModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        {
          $match: {
            conversationId: { $in: [...conversationIds, ...genericConversationIds] },
            recipientId: new Types.ObjectId(userId),
            readAt: null,
          },
        },
        { $group: { _id: "$conversationId", count: { $sum: 1 } } },
      ]),
    ]);

    const jobMap = new Map(jobs.map((job) => [String(job._id), job]));
    const workMap = new Map(works.map((work) => [String(work._id), work]));
    const userMap = new Map(users.map((user) => [String(user._id), user]));
    const unreadMap = new Map(unreadCounts.map((item) => [String(item._id), item.count]));

    const jobItems = conversations.map((conversation) => {
      const counterpartId =
        String(conversation.seekerId) === userId
          ? String(conversation.recruiterId)
          : String(conversation.seekerId);
      const counterpart = userMap.get(counterpartId);
      const job = jobMap.get(String(conversation.jobId));

      return {
        id: String(conversation._id),
        type: "job" as const,
        job: job ? { id: String(job._id), title: job.title, slug: job.slug } : null,
        work: null,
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
    const genericItems = genericConversations.map((conversation) => {
      const counterpartId =
        String(conversation.participantA) === userId
          ? String(conversation.participantB)
          : String(conversation.participantA);
      const counterpart = userMap.get(counterpartId);
      const work = conversation.workId ? workMap.get(String(conversation.workId)) : undefined;
      return {
        id: String(conversation._id),
        type: conversation.type,
        job: null,
        work:
          work && conversation.workId
            ? { id: String(conversation.workId), title: work.title }
            : null,
        counterpart: {
          id: counterpartId,
          fullName: counterpart?.fullName ?? "HireLoop member",
          avatarUrl: counterpart?.avatarUrl ?? null,
        },
        lastMessage:
          conversation.lastMessage === "Start a conversation" ? "" : conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt.toISOString(),
        unreadCount: unreadMap.get(String(conversation._id)) ?? 0,
      };
    });
    return [...jobItems, ...genericItems].sort(
      (left, right) =>
        new Date(right.lastMessageAt).getTime() - new Date(left.lastMessageAt).getTime(),
    );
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

  async startOpenSourceWorkConversation(
    userId: string,
    workId: string,
    message: string,
  ): Promise<{ conversationId: string }> {
    assertObjectId(workId);
    const work = await OpenSourceWorkModel.findById(workId);
    if (!work) throw AppError.notFound("Open Source Work post not found");
    if (work.status === "in_progress") {
      throw AppError.notFound("Open Source Work post not found");
    }
    if (String(work.creatorId) === userId) {
      throw AppError.badRequest("You cannot request to work on your own post");
    }

    const conversation = await this.findOrCreateGenericConversation(
      userId,
      String(work.creatorId),
      "open_source_work",
      workId,
    );
    await this.createGenericMessage(userId, conversation, message);
    return { conversationId: String(conversation._id) };
  }

  async getMessages(userId: string, conversationId: string): Promise<MessageItem[]> {
    const genericConversation = await this.getGenericParticipantConversation(
      userId,
      conversationId,
    );
    if (genericConversation) {
      const messages = await DirectMessageModel.find({ conversationId: genericConversation._id })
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

  async sendMessage(userId: string, conversationId: string, message: string): Promise<MessageItem> {
    const genericConversation = await this.getGenericParticipantConversation(
      userId,
      conversationId,
    );
    if (genericConversation) {
      return this.createGenericMessage(userId, genericConversation, message);
    }
    const conversation = await this.getParticipantConversation(userId, conversationId);
    const recipientId =
      String(conversation.seekerId) === userId ? conversation.recruiterId : conversation.seekerId;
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
    const genericConversation = await this.getGenericParticipantConversation(
      userId,
      conversationId,
    );
    if (genericConversation) {
      const result = await DirectMessageModel.updateMany(
        {
          conversationId: genericConversation._id,
          recipientId: userId,
          readAt: null,
        },
        { $set: { readAt: new Date() } },
      );
      return result.modifiedCount;
    }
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

  private async getGenericParticipantConversation(userId: string, conversationId: string) {
    assertObjectId(conversationId);
    return GenericConversationModel.findOne({
      _id: conversationId,
      $or: [{ participantA: userId }, { participantB: userId }],
    });
  }

  private async findOrCreateGenericConversation(
    userId: string,
    counterpartId: string,
    type: "support" | "open_source_work",
    workId?: string,
  ) {
    const [participantA, participantB] = [userId, counterpartId].sort();
    const query = {
      type,
      workId: workId ?? null,
      participantA,
      participantB,
    };
    const now = new Date();
    return GenericConversationModel.findOneAndUpdate(
      query,
      {
        $setOnInsert: {
          lastMessage: "Start a conversation",
          lastMessageAt: now,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  private async createGenericMessage(
    userId: string,
    conversation: Awaited<ReturnType<MessageService["findOrCreateGenericConversation"]>>,
    message: string,
  ): Promise<MessageItem> {
    const recipientId =
      String(conversation.participantA) === userId
        ? String(conversation.participantB)
        : String(conversation.participantA);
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
}

export function createMessageService(): MessageService {
  return new MessageService();
}
