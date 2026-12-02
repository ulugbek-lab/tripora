import { UnauthorizedException, CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '../auth.service';
import { Message } from 'apps/nestar-api/src/libs/enums/common.enum';

@Injectable()
export class RolesGuard implements CanActivate {
	constructor(
		private reflector: Reflector,
		private authService: AuthService,
	) {}

	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		const roles = this.reflector.get<string[]>('roles', context.getHandler());
		if (!roles?.length) return false;

		console.info(`--- @guard() Authentication [RolesGuard]: ${roles} ---`);

		if (context.contextType === 'graphql') {
			const request = context.getArgByIndex(2).req;
			const bearerToken = request.headers.authorization;
			if (typeof bearerToken !== 'string' || !/^Bearer \S+$/i.test(bearerToken)) throw new UnauthorizedException(Message.TOKEN_NOT_EXIST);

			const token = bearerToken.split(' ')[1];
			let authMember;
			try { authMember = await this.authService.verifyToken(token); }
			catch { throw new UnauthorizedException(Message.NOT_AUTHENTICATED); }
			if (!authMember) throw new UnauthorizedException(Message.NOT_AUTHENTICATED);
			if (!roles.includes(authMember.memberType)) throw new ForbiddenException(Message.ONLY_SPECIFIC_ROLES_ALLOWED);

			console.log('memberNick[roles] =>', authMember.memberNick);
			request.body.authMember = authMember;
			return true;
		}
		

		return false;
	}
}
