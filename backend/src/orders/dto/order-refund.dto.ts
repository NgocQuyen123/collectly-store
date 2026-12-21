import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { RefundBankAccountDto } from '../../refunds/dto/refund.dto';

/** Admin tạo khoản hoàn tiền tay cho đơn (bồi thường, hoàn một phần…). */
export class CreateOrderRefundDto {
  @Type(() => Number)
  @IsInt({ message: 'Số tiền hoàn phải là số nguyên (VND)' })
  @Min(1000, { message: 'Số tiền hoàn tối thiểu 1.000đ' })
  amount: number;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập lý do hoàn tiền' })
  @MaxLength(300)
  reason: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RefundBankAccountDto)
  bankAccount?: RefundBankAccountDto;
}
