import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { TokenPayload } from './jwt';

/**
 * Người dùng đã đăng nhập, do `JwtAuthGuard` gắn vào request.
 * Chỉ dùng trên route có `@UseGuards(JwtAuthGuard)`.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): TokenPayload =>
    context.switchToHttp().getRequest<{ user: TokenPayload }>().user,
);
