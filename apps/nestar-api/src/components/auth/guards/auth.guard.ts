import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { Message } from 'apps/nestar-api/src/libs/enums/common.enum';

@Injectable()
export class AuthGuard implements CanActivate {
	constructor(private authService: AuthService) {}

	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		console.info('--- @guard() Authentication [AuthGuard] ---');

		if (context.contextType === 'graphql') {
			const request = context.getArgByIndex(2).req;

			const bearerToken = request.headers.authorization;
			if (typeof bearerToken !== 'string' || !/^Bearer \S+$/i.test(bearerToken)) throw new UnauthorizedException(Message.TOKEN_NOT_EXIST);
			const token = bearerToken.split(' ')[1];
			let authMember;
			try { authMember = await this.authService.verifyToken(token); }
			catch { throw new UnauthorizedException(Message.NOT_AUTHENTICATED); }
			if (!authMember) throw new UnauthorizedException(Message.NOT_AUTHENTICATED);

			console.log('memberNick[auth] =>', authMember.memberNick);
			request.body.authMember = authMember;

			return true;
		}
		

		return false;
	}
}
