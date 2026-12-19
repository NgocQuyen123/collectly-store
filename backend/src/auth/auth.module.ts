import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SettingsModule } from '../settings/settings.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification.service';
import { FacebookIdentityClient } from './facebook-identity.client';
import { GoogleIdentityClient } from './google-identity.client';
import { PasswordResetService } from './password-reset.service';
import {
  EmailVerification,
  EmailVerificationSchema,
} from './schemas/email-verification.schema';
import {
  LoginChallenge,
  LoginChallengeSchema,
} from './schemas/login-challenge.schema';
import { StaffTwoFactorService } from './staff-two-factor.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: EmailVerification.name, schema: EmailVerificationSchema },
      { name: LoginChallenge.name, schema: LoginChallengeSchema },
    ]),
    UsersModule,
    SettingsModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    EmailVerificationService,
    PasswordResetService,
    StaffTwoFactorService,
    GoogleIdentityClient,
    FacebookIdentityClient,
  ],
})
export class AuthModule {}
