import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { verifyToken } from './jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization as string | undefined;
    const [scheme, token] = authorization?.split(' ') ?? [];
    const user = scheme === 'Bearer' && token ? verifyToken(token) : null;
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập');
    request.user = user;
    return true;
  }
}
