import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Types } from 'mongoose';
import { AuthMember } from '../auth/decorators/authMember.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { MemberType } from '../../libs/enums/member.enum';
import { Conversation, Conversations } from '../../libs/dto/messaging/conversation';
import { Message, Messages } from '../../libs/dto/messaging/message';
import {
	ConversationsInquiry,
	CreateConversationInput,
	MarkMessagesReadInput,
	MessagesInquiry,
	SendMessageInput,
} from '../../libs/dto/messaging/messaging.input';
import { MessagingService } from './messaging.service';

@Resolver()
export class MessagingResolver {
	constructor(private readonly messagingService: MessagingService) {}

	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Mutation(() => Conversation)
	public createConversation(
		@AuthMember('_id') memberId: Types.ObjectId,
		@Args('input') input: CreateConversationInput,
	): Promise<Conversation> {
		return this.messagingService.createConversation(memberId, input);
	}

	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Query(() => Conversations)
	public getMyConversations(
		@AuthMember('_id') memberId: Types.ObjectId,
		@Args('input') input: ConversationsInquiry,
	): Promise<Conversations> {
		return this.messagingService.getMyConversations(memberId, input);
	}

	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Query(() => Messages)
	public getMessages(
		@AuthMember('_id') memberId: Types.ObjectId,
		@Args('input') input: MessagesInquiry,
	): Promise<Messages> {
		return this.messagingService.getMessages(memberId, input);
	}

	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Mutation(() => Message)
	public sendMessage(
		@AuthMember('_id') memberId: Types.ObjectId,
		@Args('input') input: SendMessageInput,
	): Promise<Message> {
		return this.messagingService.sendMessage(memberId, input);
	}

	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Mutation(() => Int)
	public markMessagesRead(
		@AuthMember('_id') memberId: Types.ObjectId,
		@Args('input') input: MarkMessagesReadInput,
	): Promise<number> {
		return this.messagingService.markMessagesRead(memberId, input);
	}

	@Roles(MemberType.USER, MemberType.AGENT)
	@UseGuards(RolesGuard)
	@Query(() => Int)
	public getUnreadMessageCount(@AuthMember('_id') memberId: Types.ObjectId): Promise<number> {
		return this.messagingService.getUnreadMessageCount(memberId);
	}
}
