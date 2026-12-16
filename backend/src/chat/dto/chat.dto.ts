import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

export class SendMessageDto {
  @IsOptional() @IsString() @MaxLength(2000) content?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @IsUrl({ protocols: ['https', 'http'], require_tld: false }, { each: true })
  images?: string[];

  @IsOptional() @IsString() @MaxLength(64) clientId?: string;
}

export class MessagesQueryDto {
  /** Lấy tin cũ hơn mốc này (ISO). */
  @IsOptional() @IsString() before?: string;
}

export class ConversationsQueryDto {
  @IsOptional() @IsIn(['open', 'closed']) status?: string;
  @IsOptional() @IsString() @MaxLength(60) search?: string;
  @IsOptional() @IsIn(['true']) unread?: string;
}

export class ConversationStatusDto {
  @IsIn(['open', 'closed']) status: 'open' | 'closed';
}
