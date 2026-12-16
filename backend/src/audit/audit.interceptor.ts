import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { tap } from 'rxjs';
import type { TokenPayload } from '../common/auth/jwt';
import { AuditService } from './audit.service';

/** Ghi nhật ký mọi thao tác thay đổi dữ liệu (POST/PUT/PATCH/DELETE) của admin và nhân viên (UC41). */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    if (context.getType() !== 'http') return next.handle();
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: TokenPayload }>();
    const user = request.user;
    if (
      request.method === 'GET' ||
      !user ||
      (user.role !== 'admin' && user.role !== 'staff')
    )
      return next.handle();

    const base = {
      actorId: user.sub,
      actorRole: user.role,
      method: request.method,
      path: request.originalUrl,
      ip: request.ip,
    };
    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse<Response>();
          void this.audit.record({
            ...base,
            statusCode: response.statusCode,
            success: true,
          });
        },
        error: (error: unknown) => {
          void this.audit.record({
            ...base,
            statusCode:
              error instanceof HttpException ? error.getStatus() : 500,
            success: false,
            error: error instanceof Error ? error.message : undefined,
          });
        },
      }),
    );
  }
}
