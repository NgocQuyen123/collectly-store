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
import { ChatService } from './chat.service';
import {
  ConversationsQueryDto,
  ConversationStatusDto,
  MessagesQueryDto,
  SendMessageDto,
} from './dto/chat.dto';

@Controller('chat/me')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  getMine(@Query() query: MessagesQueryDto, @CurrentUser() user: TokenPayload) {
    return this.chat.getMine(user.sub, query);
  }

  @Post('messages')
  send(@Body() dto: SendMessageDto, @CurrentUser() user: TokenPayload) {
    return this.chat.sendAsCustomer(user.sub, dto);
  }

  @Patch('read')
  markRead(@CurrentUser() user: TokenPayload) {
    return this.chat.markReadByCustomer(user.sub);
  }
}

@Controller('admin/chat/conversations')
@StaffAccess('chat')
export class AdminChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@Query() query: ConversationsQueryDto) {
    return this.chat.listConversations(query);
  }

  @Get('unread-count')
  unreadCount() {
    return this.chat.countUnreadForStaff();
  }

  @Get(':id')
  detail(@Param('id') id: string, @Query() query: MessagesQueryDto) {
    return this.chat.conversationDetail(id, query);
  }

  @Post(':id/messages')
  send(
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.chat.sendAsStaff(id, user.sub, dto);
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string) {
    return this.chat.markReadByStaff(id);
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body() dto: ConversationStatusDto) {
    return this.chat.setStatus(id, dto.status);
  }
}
