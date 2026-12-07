import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyResetOtpDto } from './dto/verify-reset-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { CreateAccountDto } from './dto/create-account.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('register') register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }
  @Post('admin/accounts') @UseGuards(JwtAuthGuard, AdminGuard) createAccount(
    @Body() dto: CreateAccountDto,
  ) {
    return this.auth.createAccount(dto);
  }
  @Post('google/register') registerWithGoogle(
    @Body('credential') credential: string,
  ) {
    return this.auth.registerWithGoogle(credential);
  }
  @Post('login') login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }
  @Post('forgot-password') requestPasswordReset(
    @Body() dto: ForgotPasswordDto,
  ) {
    return this.auth.requestPasswordReset(dto);
  }
  @Post('verify-reset-otp') verifyPasswordResetOtp(
    @Body() dto: VerifyResetOtpDto,
  ) {
    return this.auth.verifyPasswordResetOtp(dto);
  }
  @Post('reset-password') resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }
}
