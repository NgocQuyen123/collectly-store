import {
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  INVOICE_STATUSES,
  type InvoiceStatus,
} from '../schemas/invoice.schema';

export class InvoicesQueryDto {
  @IsOptional() @IsIn(INVOICE_STATUSES) status?: InvoiceStatus;
  @IsOptional() @IsIn(['yes', 'no']) sent?: 'yes' | 'no';
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsString() page?: string;
}

export class IssueInvoiceDto {
  @IsMongoId() orderId: string;
}

export class CancelInvoiceDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập lý do huỷ hóa đơn' })
  @MaxLength(300)
  reason: string;
}
