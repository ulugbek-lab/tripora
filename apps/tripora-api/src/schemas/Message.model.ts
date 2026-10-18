import { Schema } from 'mongoose';
import { Message } from '../libs/dto/messaging/message';
import { MessageStatus, MessageType } from '../libs/enums/message.enum';

const MessageSchema = new Schema<Message>(
	{
		conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
		senderId: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
		receiverId: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
		messageType: { type: String, enum: MessageType, required: true, default: MessageType.TEXT },
		messageContent: { type: String, required: true, trim: true },
		messageStatus: { type: String, enum: MessageStatus, required: true, default: MessageStatus.SENT },
		readAt: { type: Date },
	},
	{ timestamps: true, collection: 'messages' },
);
MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ receiverId: 1, messageStatus: 1 });

export default MessageSchema;
