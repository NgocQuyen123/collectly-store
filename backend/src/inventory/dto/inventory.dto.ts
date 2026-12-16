import {
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  NotEquals,
} from 'class-validator';

/** Nhập hàng (số dương) hoặc điều chỉnh (âm/dương) một biến thể. */
export class AdjustStockDto {
  @IsMongoId() productId: string;
  @IsString() @IsNotEmpty() sku: string;
  @IsIn(['import', 'adjust']) type: 'import' | 'adjust';
  @IsInt({ message: 'Số lượng phải là số nguyên' })
  @NotEquals(0, { message: 'Số lượng phải khác 0' })
  quantity: number;
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập ghi chú/lý do' })
  @MaxLength(300)
  note: string;
}

export class InventoryQueryDto {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsIn(['true', 'false']) lowOnly?: string;
  @IsOptional() @IsString() page?: string;
}

export class InventoryLogQueryDto {
  @IsOptional() @IsMongoId() productId?: string;
  @IsOptional() @IsString() @MaxLength(100) sku?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() page?: string;
}
