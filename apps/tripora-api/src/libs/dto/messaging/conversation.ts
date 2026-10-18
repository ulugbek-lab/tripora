import { Field, ObjectType } from '@nestjs/graphql';
import { Types } from 'mongoose';
import { Member, TotalCounter } from '../member/member';
import { Message } from './message';

@ObjectType()
export class Conversation {
	@Field(() => String)
	_id: Types.ObjectId;

	@Field(() => [String])
	participantIds: Types.ObjectId[];

	// Internal deduplication key, not a client-controlled GraphQL field.
	participantKey: string;

	@Field(() => String, { nullable: true })
	lastMessageId?: Types.ObjectId;

	@Field(() => Date, { nullable: true })
	lastMessageAt?: Date;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Date)
	updatedAt: Date;

	/** From population/aggregation when requested. */
	@Field(() => [Member], { nullable: true })
	participantData?: Member[];

	@Field(() => Message, { nullable: true })
	lastMessageData?: Message;
}

@ObjectType()
export class Conversations {
	@Field(() => [Conversation])
	list: Conversation[];

	@Field(() => [TotalCounter], { nullable: true })
	metaCounter: TotalCounter[];
}
