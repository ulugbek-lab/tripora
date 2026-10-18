import { Logger } from '@nestjs/common';
import { OnGatewayInit, WebSocketServer, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Server } from 'ws';
import * as WebSocket from 'ws';
import { AuthService } from '../components/auth/auth.service';
import { Member } from '../libs/dto/member/member';
import * as url from 'url';
import { Types } from 'mongoose';
import { Message as PrivateMessage } from '../libs/dto/messaging/message';
import { MemberType } from '../libs/enums/member.enum';

interface MessageReceivedPayload {
	event: 'messageReceived';
	conversationId: Types.ObjectId;
	message: Pick<
		PrivateMessage,
		| '_id'
		| 'conversationId'
		| 'senderId'
		| 'receiverId'
		| 'messageType'
		| 'messageContent'
		| 'messageStatus'
		| 'readAt'
		| 'createdAt'
		| 'updatedAt'
	>;
}

interface MessagesReadPayload {
	event: 'messagesRead';
	conversationId: Types.ObjectId;
	readerId: Types.ObjectId;
	readAt: Date;
}

interface MessagePayload {
	event: string;
	text: string;
	memberData: Member | null;
}

interface InfoPayload {
	event: string;
	totalClients: number;
	memberData: Member | null;
	action: string;
}

@WebSocketGateway({ transports: ['websocket'], secure: false })
export class SocketGateway implements OnGatewayInit {
	private logger: Logger = new Logger('SocketEventsGateway');
	private summaryClient: number = 0;
	private clientsAuthMap = new Map<WebSocket, Member | null>();
	private messagesList: MessagePayload[] = [];

	constructor(private authService: AuthService) {}

	@WebSocketServer()
	server: Server;

	afterInit(server: Server) {
		this.logger.verbose(`WebSocket Server Initialized & total:[${this.summaryClient}]`);
	}

	private async retrieveAuth(req: any): Promise<Member | null> {
		try {
			const parseUrl = url.parse(req.url, true);
			const { token } = parseUrl.query;
			return await this.authService.verifyToken(token as string);
		} catch (err) {
			return null;
		}
	}

	public async handleConnection(client: WebSocket, req: any) {
		const authMember = await this.retrieveAuth(req);
		// Authentication can finish after the socket has already disconnected.
		if (client.readyState !== WebSocket.OPEN) return;
		this.summaryClient++;
		this.clientsAuthMap.set(client, authMember);
		const clientNick: string = authMember?.memberNick ?? 'Guest';

		this.logger.verbose(`Connection [${clientNick}] & total: [${this.summaryClient}]`);

		const infoMsg: InfoPayload = {
			event: 'info',
			totalClients: this.summaryClient,
			memberData: authMember,
			action: 'joined',
		};

		this.emitMessage(infoMsg);

		//Client message
		client.send(JSON.stringify({ event: 'getMessages', list: this.messagesList }));
	}

	public async handleDisconnect(client: WebSocket) {
		if (!this.clientsAuthMap.has(client)) return;
		const authMember = this.clientsAuthMap.get(client) ?? null;
		this.summaryClient--;
		this.clientsAuthMap.delete(client);

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`Disconnection & [${clientNick}]& total: [${this.summaryClient}]`);

		const infoMsg: InfoPayload = {
			event: 'info',
			totalClients: this.summaryClient,
			memberData: authMember,
			action: 'left',
		};
		this.boradcastMessage(client, infoMsg);
	}

	@SubscribeMessage('message')
	public async handleMessage(client: any, payload: string): Promise<void> {
		const authMember = this.clientsAuthMap.get(client) ?? null;
		const newMessage: MessagePayload = { event: 'message', text: payload, memberData: authMember };

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`NEW MESSAGE:[${clientNick}] ${payload}`);

		this.messagesList.push(newMessage);
		if (this.messagesList.length >= 5) this.messagesList.splice(0, this.messagesList.length - 5);

		this.emitMessage(newMessage);
	}

	// Private messaging events originate only from the persisted GraphQL flow.
	public emitMessageReceived(message: PrivateMessage): void {
		this.emitToMember(message.receiverId, {
			event: 'messageReceived',
			conversationId: message.conversationId,
			message: {
				_id: message._id,
				conversationId: message.conversationId,
				senderId: message.senderId,
				receiverId: message.receiverId,
				messageType: message.messageType,
				messageContent: message.messageContent,
				messageStatus: message.messageStatus,
				readAt: message.readAt,
				createdAt: message.createdAt,
				updatedAt: message.updatedAt,
			},
		});
	}

	public emitMessagesRead(
		receiverId: Types.ObjectId,
		conversationId: Types.ObjectId,
		readerId: Types.ObjectId,
		readAt: Date,
	): void {
		this.emitToMember(receiverId, { event: 'messagesRead', conversationId, readerId, readAt });
	}

	private emitToMember(memberId: Types.ObjectId, payload: MessageReceivedPayload | MessagesReadPayload): void {
		// Delivery is best effort; a disconnected receiver never makes GraphQL fail.
		for (const [client, member] of this.clientsAuthMap) {
			if (
				!member ||
				!member._id.equals(memberId) ||
				![MemberType.USER, MemberType.AGENT].includes(member.memberType) ||
				client.readyState !== WebSocket.OPEN
			)
				continue;
			try {
				client.send(JSON.stringify(payload), (error) => {
					if (error) this.logger.warn('Private messaging event could not be delivered.');
				});
			} catch {
				this.logger.warn('Private messaging event could not be delivered.');
			}
		}
	}

	private boradcastMessage(sender: WebSocket, message: InfoPayload | MessagePayload) {
		this.server.clients.forEach((client) => {
			if (client !== sender && client.readyState === WebSocket.OPEN) {
				client.send(JSON.stringify(message));
			}
		});
	}

	private emitMessage(message: InfoPayload | MessagePayload) {
		this.server.clients.forEach((client) => {
			if (client.readyState === WebSocket.OPEN) {
				client.send(JSON.stringify(message));
			}
		});
	}
}

/**
 MESSAGE TARGET: 

 1. CLIENT (ONLY CLIENT)
 2. BORADCAST (EXCEPT CLIENT)
 3. EMIT (ALL CLEINTS )
 */
