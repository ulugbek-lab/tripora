import { Logger } from '@nestjs/common';
import { OnGatewayInit, WebSocketServer, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Server } from 'ws';
import * as WebSocket from 'ws';
import { AuthService } from '../components/auth/auth.service';
import { Member } from '../libs/dto/member/member';
import * as url from 'url';

interface MessagePayload {
	event: string;
	text: string;
	memberData: Partial<Member>;
}

interface InfoPayload {
	event: string;
	totalClients: number;
	memberData: Partial<Member>;
	action: string;
}

@WebSocketGateway({ transports: ['websocket'], secure: false })
export class SocketGateway implements OnGatewayInit {
	private logger: Logger = new Logger('SocketEventsGateway');
	private summaryClient: number = 0;
	private clientsAuthMap = new Map<WebSocket, Member>();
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
		if (client.readyState !== WebSocket.OPEN) return;
		if (!authMember) {
			client.close(1008, 'Authentication required');
			return;
		}
		this.clientsAuthMap.set(client, authMember);
		this.summaryClient++;
		const clientNick: string = authMember?.memberNick ?? 'Guest';

		this.logger.verbose(`Connection [${clientNick}] & total: [${this.summaryClient}]`);

		const infoMsg: InfoPayload = {
			event: 'info',
			totalClients: this.summaryClient,
			memberData: this.publicMember(authMember),
			action: 'joined',
		};

		this.emitMessage(infoMsg);

		//Client message
		client.send(JSON.stringify({ event: 'getMessages', list: this.messagesList }));
	}

	public async handleDisconnect(client: WebSocket) {
		const authMember = this.clientsAuthMap.get(client);
		if (!authMember) return;
		this.summaryClient--;
		this.clientsAuthMap.delete(client);

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`Disconnection & [${clientNick}]& total: [${this.summaryClient}]`);

		const infoMsg: InfoPayload = {
			event: 'info',
			totalClients: this.summaryClient,
			memberData: this.publicMember(authMember),
			action: 'left',
		};
		this.boradcastMessage(client, infoMsg);
	}

	@SubscribeMessage('message')
	public async handleMessage(client: any, payload: string): Promise<void> {
		const authMember = this.clientsAuthMap.get(client);
		if (!authMember || typeof payload !== 'string' || !payload.trim() || payload.length > 2000) return;
		const newMessage: MessagePayload = { event: 'message', text: payload.trim(), memberData: this.publicMember(authMember) };

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`NEW MESSAGE:[${clientNick}]`);

		this.messagesList.push(newMessage);
		if (this.messagesList.length >= 5) this.messagesList.splice(0, this.messagesList.length - 5);

		this.emitMessage(newMessage);
	}

	private publicMember(member: Member): Partial<Member> {
		return { _id: member._id, memberNick: member.memberNick, memberImage: member.memberImage, memberType: member.memberType };
	}

	private boradcastMessage(sender: WebSocket, message: InfoPayload | MessagePayload) {
		this.server.clients.forEach((client) => {
			if (client !== sender && this.clientsAuthMap.has(client) && client.readyState === WebSocket.OPEN) {
				client.send(JSON.stringify(message));
			}
		});
	}

	private emitMessage(message: InfoPayload | MessagePayload) {
		this.server.clients.forEach((client) => {
			if (this.clientsAuthMap.has(client) && client.readyState === WebSocket.OPEN) {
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
