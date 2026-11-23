import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SmtpMailerService } from './smtp-mailer.service';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AdminGuard } from '../common/auth/admin.guard';

@Module({ imports: [UsersModule], controllers: [AuthController], providers: [AuthService, SmtpMailerService, JwtAuthGuard, AdminGuard] })
export class AuthModule {}
