import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { AuthService } from './auth.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
  ResendVerificationDto,
  VerifyEmailDto,
} from './dto/email-verification.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { FacebookTokenDto } from './dto/facebook.dto';
import { GoogleCredentialDto } from './dto/google.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendLoginCodeDto, VerifyLoginCodeDto } from './dto/two-factor.dto';
import { VerifyResetOtpDto } from './dto/verify-reset-otp.dto';
import { EmailVerificationService } from './email-verification.service';
import { PasswordResetService } from './password-reset.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly verification: EmailVerificationService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('login/verify-code')
  @HttpCode(200)
  verifyLoginCode(@Body() dto: VerifyLoginCodeDto) {
    return this.auth.verifyLoginCode(dto);
  }

  @Post('login/resend-code')
  @HttpCode(200)
  resendLoginCode(@Body() dto: ResendLoginCodeDto) {
    return this.auth.resendLoginCode(dto);
  }

  @Post('facebook')
  @HttpCode(200)
  loginWithFacebook(@Body() dto: FacebookTokenDto) {
    return this.auth.loginWithFacebook(dto.accessToken);
  }

  @Post('google')
  @HttpCode(200)
  loginWithGoogle(@Body() dto: GoogleCredentialDto) {
    return this.auth.loginWithGoogle(dto.credential);
  }

  @Post('verify-email')
  @HttpCode(200)
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.verification.verify(dto.token);
  }

  @Post('resend-verification')
  @HttpCode(200)
  resendVerification(@Body() dto: ResendVerificationDto) {
    return this.verification.resend(dto.email);
  }

  @Post('change-password')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  changePassword(
    @CurrentUser() user: TokenPayload,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.auth.changePassword(user.sub, dto);
  }

  @Post('forgot-password')
  @HttpCode(200)
  requestPasswordReset(@Body() dto: ForgotPasswordDto) {
    return this.passwordReset.request(dto);
  }

  @Post('verify-reset-otp')
  @HttpCode(200)
  verifyPasswordResetOtp(@Body() dto: VerifyResetOtpDto) {
    return this.passwordReset.verify(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.passwordReset.reset(dto);
  }
}
