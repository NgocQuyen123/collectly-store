import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification.service';
import { GoogleIdentityClient } from './google-identity.client';
import { PasswordResetService } from './password-reset.service';
import {
  EmailVerification,
  EmailVerificationSchema,
} from './schemas/email-verification.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: EmailVerification.name, schema: EmailVerificationSchema },
    ]),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    EmailVerificationService,
    PasswordResetService,
    GoogleIdentityClient,
  ],
})
export class AuthModule {}
