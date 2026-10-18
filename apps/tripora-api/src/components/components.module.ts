import { MessagingModule } from './messaging/messaging.module';
import { TravelAiModule } from './travel-ai/travel-ai.module';
import { Module } from '@nestjs/common';
import { MemberModule } from './member/member.module';
import { TravelPackageModule } from './travel-package/travel-package.module';
import { AuthModule } from './auth/auth.module';
import { CommentModule } from './comment/comment.module';
import { LikeModule } from './like/like.module';
import { ViewModule } from './view/view.module';
import { FollowModule } from './follow/follow.module';
import { BoardArticleModule } from './board-article/board-article.module';

@Module({
	imports: [
		MessagingModule,
		TravelAiModule,
		MemberModule,
		AuthModule,
		TravelPackageModule,
		BoardArticleModule,
		CommentModule,
		LikeModule,
		ViewModule,
		FollowModule,
	],
})
export class ComponentsModule {}
