import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { MATCH_STATUSES } from '../schemas/webhook-log.schema';

export class TransactionsQueryDto {
  @IsOptional() @IsIn(MATCH_STATUSES) matchStatus?: string;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsString() page?: string;
}

export class AssignTransactionDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã đơn hàng' })
  @MaxLength(40)
  orderCode: string;
}
