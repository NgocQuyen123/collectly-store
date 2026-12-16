import { Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class RefundBankAccountDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên ngân hàng' })
  @MaxLength(120)
  bankName: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập số tài khoản' })
  @MaxLength(40)
  accountNumber: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên chủ tài khoản' })
  @MaxLength(120)
  accountName: string;
}

export class RefundQueryDto {
  @IsOptional()
  @IsIn(['pending', 'completed'])
  status?: 'pending' | 'completed';

  @IsOptional()
  @IsString()
  @MaxLength(60)
  search?: string;

  @IsOptional()
  @IsString()
  page?: string;
}

export class CompleteRefundDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mã giao dịch hoàn tiền' })
  @MaxLength(120)
  transactionRef: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RefundBankAccountDto)
  bankAccount?: RefundBankAccountDto;
}
