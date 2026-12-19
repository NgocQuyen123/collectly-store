import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class SupplierDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên nhà cung cấp' })
  @MaxLength(200)
  name: string;

  @IsOptional() @IsString() @MaxLength(30) phone?: string;

  @IsOptional()
  @ValidateIf((dto: SupplierDto) => !!dto.email)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email?: string;

  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsString() @MaxLength(20) taxCode?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class SupplierStatusDto {
  @IsBoolean() isActive: boolean;
}

export class SuppliersQueryDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  /** 'true' = cả nhà cung cấp đã ngừng giao dịch. */
  @IsOptional() @IsString() all?: string;
}

export class ReceiptItemDto {
  @IsMongoId() productId: string;
  @IsString() @IsNotEmpty() @MaxLength(100) sku: string;

  @Type(() => Number)
  @IsInt({ message: 'Số lượng nhập phải là số nguyên' })
  @Min(1, { message: 'Số lượng nhập tối thiểu 1' })
  @Max(100_000)
  quantity: number;

  @Type(() => Number)
  @IsInt({ message: 'Giá nhập phải là số nguyên (VND)' })
  @Min(0, { message: 'Giá nhập không được âm' })
  @Max(10_000_000_000)
  unitCost: number;
}

export class CreateReceiptDto {
  @IsOptional() @IsMongoId() supplierId?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Phiếu nhập cần ít nhất 1 dòng hàng' })
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ReceiptItemDto)
  items: ReceiptItemDto[];

  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsDateString() receivedAt?: string;
}

export class ReceiptsQueryDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsMongoId() supplierId?: string;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsString() page?: string;
}
