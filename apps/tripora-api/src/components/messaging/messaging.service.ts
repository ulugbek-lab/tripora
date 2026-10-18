import { SocketGateway } from '../../socket/socket.gateway';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Member } from '../../libs/dto/member/member';
import { MemberStatus, MemberType } from '../../libs/enums/member.enum';
import { Conversation, Conversations } from '../../libs/dto/messaging/conversation';
import { Message, Messages } from '../../libs/dto/messaging/message';
import {
	ConversationsInquiry,
	CreateConversationInput,
	MarkMessagesReadInput,
	MessagesInquiry,
	SendMessageInput,
} from '../../libs/dto/messaging/messaging.input';
import { Direction, Message as ErrorMessage } from '../../libs/enums/common.enum';
import { MessageStatus, MessageType } from '../../libs/enums/message.enum';
import { buildParticipantKey } from '../../schemas/Conversation.model';

@Injectable()
export class MessagingService {
	constructor(
		@InjectModel('Member') private readonly memberModel: Model<Member>,
		@InjectModel('Conversation') private readonly conversationModel: Model<Conversation>,
		@InjectModel('Message') private readonly messageModel: Model<Message>,
		private readonly socketGateway: SocketGateway,
	) {}

	// The caller must supply the authenticated member ID, never an input owner ID.
	public async validateParticipants(memberId: Types.ObjectId, targetMemberId: Types.ObjectId) {
		if (memberId.equals(targetMemberId)) {
			throw new BadRequestException('A conversation requires two different members.');
		}

		const members = await this.memberModel
			.find({
				_id: { $in: [memberId, targetMemberId] },
				memberStatus: MemberStatus.ACTIVE,
			})
			.select('_id memberType')
			.lean()
			.exec();

		const types = members.map((member) => member.memberType);
		if (members.length !== 2 || !types.includes(MemberType.USER) || !types.includes(MemberType.AGENT)) {
			throw new ForbiddenException('Messaging is only available between an active USER and AGENT.');
		}

		const participantIds = [memberId, targetMemberId];
		return { participantIds, participantKey: buildParticipantKey(participantIds) };
	}
	public async createConversation(memberId: Types.ObjectId, input: CreateConversationInput): Promise<Conversation> {
		const participants = await this.validateParticipants(memberId, new Types.ObjectId(input.targetMemberId));
		const existing = await this.conversationModel
			.findOne({ participantKey: participants.participantKey })
			.lean()
			.exec();
		if (existing) return existing;
		try {
			return await this.conversationModel.create(participants);
		} catch (error) {
			if ((error as { code?: number }).code !== 11000) throw error;
			const conversation = await this.conversationModel
				.findOne({ participantKey: participants.participantKey })
				.lean()
				.exec();
			if (!conversation) throw error;
			return conversation;
		}
	}

	public async getMyConversations(memberId: Types.ObjectId, input: ConversationsInquiry): Promise<Conversations> {
		const result = await this.conversationModel
			.aggregate<Conversations>([
				{ $match: { participantIds: memberId } },
				{ $addFields: { activityAt: { $ifNull: ['$lastMessageAt', '$createdAt'] } } },
				{ $sort: { activityAt: -1, _id: -1 } },
				{
					$facet: {
						list: [
							{ $skip: (input.page - 1) * input.limit },
							{ $limit: input.limit },
							{
								$lookup: {
									from: 'members',
									localField: 'participantIds',
									foreignField: '_id',
									as: 'participantData',
									pipeline: [
										{
											$project: {
												_id: 1,
												memberNick: 1,
												memberFullName: 1,
												memberImage: 1,
												memberType: 1,
												memberStatus: 1,
											},
										},
									],
								},
							},
							{
								$lookup: { from: 'messages', localField: 'lastMessageId', foreignField: '_id', as: 'lastMessageData' },
							},
							{ $unwind: { path: '$lastMessageData', preserveNullAndEmptyArrays: true } },
							{ $unset: 'activityAt' },
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();
		return result[0] ?? { list: [], metaCounter: [] };
	}

	private async getParticipantConversation(memberId: Types.ObjectId, conversationId: string): Promise<Conversation> {
		const conversation = await this.conversationModel.findById(new Types.ObjectId(conversationId)).lean().exec();
		if (!conversation) throw new NotFoundException(ErrorMessage.NO_DATA_FOUND);
		if (!conversation.participantIds.some((id) => id.equals(memberId))) {
			throw new ForbiddenException(ErrorMessage.NOT_ALLOWED_REQUEST);
		}
		const targetId = conversation.participantIds.find((id) => !id.equals(memberId));
		if (!targetId) throw new ForbiddenException(ErrorMessage.NOT_ALLOWED_REQUEST);
		await this.validateParticipants(memberId, targetId);
		return conversation;
	}

	public async getMessages(memberId: Types.ObjectId, input: MessagesInquiry): Promise<Messages> {
		const conversation = await this.getParticipantConversation(memberId, input.search.conversationId);
		const match = { conversationId: conversation._id };
		const sort = input.sort === 'updatedAt' ? 'updatedAt' : 'createdAt';
		const direction = input.direction === Direction.DESC ? Direction.DESC : Direction.ASC;
		const [list, total] = await Promise.all([
			this.messageModel
				.find(match)
				.sort({ [sort]: direction, _id: direction })
				.skip((input.page - 1) * input.limit)
				.limit(input.limit)
				.lean()
				.exec(),
			this.messageModel.countDocuments(match).exec(),
		]);
		return { list, metaCounter: total ? [{ total }] : [] };
	}

	public async sendMessage(memberId: Types.ObjectId, input: SendMessageInput): Promise<Message> {
		const conversation = await this.getParticipantConversation(memberId, input.conversationId);
		const receiverId = conversation.participantIds.find((id) => !id.equals(memberId));
		const messageContent = input.messageContent.trim();
		if (!messageContent) throw new BadRequestException(ErrorMessage.BAD_REQUEST);
		const message = await this.messageModel.create({
			conversationId: conversation._id,
			senderId: memberId,
			receiverId,
			messageContent,
			messageType: MessageType.TEXT,
			messageStatus: MessageStatus.SENT,
		});
		// A slower concurrent send must not replace a newer inbox preview.
		await this.conversationModel
			.updateOne(
				{
					_id: conversation._id,
					$or: [{ lastMessageAt: { $exists: false } }, { lastMessageAt: { $lte: message.createdAt } }],
				},
				{ $set: { lastMessageId: message._id, lastMessageAt: message.createdAt } },
			)
			.exec();
		this.socketGateway.emitMessageReceived(message);
		return message;
	}

	public async markMessagesRead(memberId: Types.ObjectId, input: MarkMessagesReadInput): Promise<number> {
		const conversation = await this.getParticipantConversation(memberId, input.conversationId);
		const readAt = new Date();
		const result = await this.messageModel
			.updateMany(
				{
					conversationId: conversation._id,
					receiverId: memberId,
					messageStatus: MessageStatus.SENT,
				},
				{ $set: { messageStatus: MessageStatus.READ, readAt } },
			)
			.exec();
		if (result.modifiedCount > 0) {
			const senderId = conversation.participantIds.find((id) => !id.equals(memberId));
			if (senderId) this.socketGateway.emitMessagesRead(senderId, conversation._id, memberId, readAt);
		}
		return result.modifiedCount;
	}

	public async getUnreadMessageCount(memberId: Types.ObjectId): Promise<number> {
		return this.messageModel.countDocuments({ receiverId: memberId, messageStatus: MessageStatus.SENT }).exec();
	}
}
