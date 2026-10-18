import { Schema, Types } from 'mongoose';
import { Conversation } from '../libs/dto/messaging/conversation';

export function buildParticipantKey(participantIds: Types.ObjectId[]): string {
	return participantIds
		.map((id) => id.toHexString())//[aaa, bbb]
		.sort()
		.join(':');
}

const ConversationSchema = new Schema<Conversation>(
	{
		participantIds: {
			type: [{ type: Schema.Types.ObjectId, ref: 'Member' }],
			required: true,
			validate: {
				validator: (ids: Types.ObjectId[]) => ids.length === 2 && !ids[0].equals(ids[1]),
				message: 'A conversation requires exactly two different members.',
			},
		},
		participantKey: { type: String, required: true },
		lastMessageId: { type: Schema.Types.ObjectId, ref: 'Message' },
		lastMessageAt: { type: Date },
	},
	{ timestamps: true, collection: 'conversations' },
);

// Derive the key before required validation; never trust a supplied key.
ConversationSchema.pre('validate', function () {
	if (this.participantIds?.length === 2) {
		this.participantKey = buildParticipantKey(this.participantIds);
	}
});
ConversationSchema.index({ participantKey: 1 }, { unique: true });

export default ConversationSchema;
