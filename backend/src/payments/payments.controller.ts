import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentsService } from './payments.service';
import type { SepayPayload } from './payments.service';

@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('payments')
  @UseGuards(JwtAuthGuard)
  createPayment(
    @Body() dto: CreatePaymentDto,
    @Req() request: { user: { sub: string } },
  ) {
    return this.payments.createPayment(dto, request.user.sub, request.user.sub);
  }

  @Get('payments/:code/status')
  getPaymentStatus(@Param('code') code: string) {
    return this.payments.getPaymentStatus(code);
  }

  @Post('sepay-webhook')
  @HttpCode(HttpStatus.OK)
  receiveSepayWebhook(
    @Headers('x-sepay-signature') signature: string | undefined,
    @Headers('x-sepay-timestamp') timestamp: string | undefined,
    @Req() request: RawBodyRequest<Request>,
    @Body() payload: SepayPayload,
  ) {
    return this.payments.receiveSepayWebhook(signature, timestamp, request.rawBody, payload);
  }
}
