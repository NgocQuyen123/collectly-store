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
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentsService } from './payments.service';
import type { SepayPayload } from './sepay-payload';
import { SepayWebhookService } from './sepay-webhook.service';

@Controller()
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly sepayWebhook: SepayWebhookService,
  ) {}

  @Post('payments')
  @UseGuards(JwtAuthGuard)
  createPayment(
    @Body() dto: CreatePaymentDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.payments.createPayment(dto, user.sub, user.sub);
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
    return this.sepayWebhook.handle(
      signature,
      timestamp,
      request.rawBody,
      payload,
    );
  }
}
