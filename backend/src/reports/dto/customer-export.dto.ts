import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

/** Lọc khách hàng khi xuất Excel (giống bộ lọc trang Khách hàng). */
export class CustomerExportQueryDto {
  @IsOptional() @IsIn(['active', 'locked']) status?: string;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
}
