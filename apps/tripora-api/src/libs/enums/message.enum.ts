import { registerEnumType } from '@nestjs/graphql';

export enum MessageType {
	TEXT = 'TEXT',
}
registerEnumType(MessageType, { name: 'MessageType' });

export enum MessageStatus {
	SENT = 'SENT',
	READ = 'READ',
}
registerEnumType(MessageStatus, { name: 'MessageStatus' });
