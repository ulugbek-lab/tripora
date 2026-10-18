import { Field, InputType, Int } from '@nestjs/graphql';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Direction } from '../../enums/common.enum';

@InputType()
export class CreateConversationInput {
	@IsMongoId()
	@Field(() => String)
	targetMemberId: string;
}

@InputType()
export class SendMessageInput {
	@IsMongoId()
	@Field(() => String)
	conversationId: string;

	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@IsNotEmpty()
	@Field(() => String)
	messageContent: string;
}

@InputType()
export class MarkMessagesReadInput {
	@IsMongoId()
	@Field(() => String)
	conversationId: string;
}

@InputType()
export class ConversationsInquiry {
	@IsInt()
	@Min(1)
	@Field(() => Int)
	page: number;

	@IsInt()
	@Min(1)
	@Field(() => Int)
	limit: number;

	@IsOptional()
	@IsIn(['createdAt', 'updatedAt'])
	@Field(() => String, { nullable: true })
	sort?: string;

	@IsOptional()
	@IsEnum(Direction)
	@Field(() => Direction, { nullable: true })
	direction?: Direction;
}

@InputType()
export class MessagesSearch {
	@IsMongoId()
	@Field(() => String)
	conversationId: string;
}

@InputType()
export class MessagesInquiry extends ConversationsInquiry {
	@IsNotEmpty()
	@ValidateNested()
	@Type(() => MessagesSearch)
	@Field(() => MessagesSearch)
	search: MessagesSearch;
}
