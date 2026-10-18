import { Field, ObjectType } from '@nestjs/graphql';
import { Types } from 'mongoose';
import { MessageStatus, MessageType } from '../../enums/message.enum';
import { Member, TotalCounter } from '../member/member';

@ObjectType()
export class Message {
	@Field(() => String)
	_id: Types.ObjectId;

	@Field(() => String)
	conversationId: Types.ObjectId;

	@Field(() => String)
	senderId: Types.ObjectId;

	@Field(() => String)
	receiverId: Types.ObjectId;

	@Field(() => MessageType)
	messageType: MessageType;

	@Field(() => String)
	messageContent: string;

	@Field(() => MessageStatus)
	messageStatus: MessageStatus;

	@Field(() => Date, { nullable: true })
	readAt?: Date;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Date)
	updatedAt: Date;

	/** From population/aggregation when requested. */
	@Field(() => Member, { nullable: true })
	senderData?: Member;
}

@ObjectType()
export class Messages {
	@Field(() => [Message])
	list: Message[];

	@Field(() => [TotalCounter], { nullable: true })
	metaCounter: TotalCounter[];
}
