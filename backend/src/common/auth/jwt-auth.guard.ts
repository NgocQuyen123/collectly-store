import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenPayload, verifyToken } from './jwt';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: TokenPayload;
    }>();
    const authorization = request.headers.authorization;
    const [scheme, token] = authorization?.split(' ') ?? [];
    const user = scheme === 'Bearer' && token ? verifyToken(token) : null;
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập');
    request.user = user;
    return true;
  }
}
