import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import type { TokenPayload } from '../common/auth/jwt';
import { StaffAccess } from '../common/auth/permissions';
import {
  CreateReturnDto,
  ReceiveReturnDto,
  ReturnsQueryDto,
  ReviewReturnDto,
} from './dto/return.dto';
import { ReturnsService } from './returns.service';

@Controller('returns')
@UseGuards(JwtAuthGuard)
export class ReturnsController {
  constructor(private readonly returns: ReturnsService) {}

  @Post()
  create(@Body() dto: CreateReturnDto, @CurrentUser() user: TokenPayload) {
    return this.returns.create(user.sub, dto);
  }

  @Get('me')
  listMine(@CurrentUser() user: TokenPayload) {
    return this.returns.listMine(user.sub);
  }

  @Patch('me/:id/cancel')
  cancel(@Param('id') id: string, @CurrentUser() user: TokenPayload) {
    return this.returns.cancelMine(id, user.sub);
  }
}

@Controller('admin/returns')
@StaffAccess('returns')
export class AdminReturnsController {
  constructor(private readonly returns: ReturnsService) {}

  @Get()
  list(@Query() query: ReturnsQueryDto) {
    return this.returns.list(query);
  }

  @Patch(':id/review')
  review(
    @Param('id') id: string,
    @Body() dto: ReviewReturnDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.returns.review(id, dto, user.sub);
  }

  @Patch(':id/received')
  receive(
    @Param('id') id: string,
    @Body() dto: ReceiveReturnDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.returns.receive(id, dto, user.sub);
  }
}
