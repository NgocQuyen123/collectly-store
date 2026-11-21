import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get() findAll(@Query('categoryId') categoryId?: string) { return this.products.findAll(categoryId); }
  @Get(':id') findOne(@Param('id') id: string) { return this.products.findOne(id); }
  @Post() @UseGuards(JwtAuthGuard, AdminGuard) create(@Body() dto: CreateProductDto) { return this.products.create(dto); }
  @Patch(':id') @UseGuards(JwtAuthGuard, AdminGuard) update(@Param('id') id: string, @Body() dto: UpdateProductDto) { return this.products.update(id, dto); }
  @Delete(':id') @UseGuards(JwtAuthGuard, AdminGuard) remove(@Param('id') id: string) { return this.products.remove(id); }
}
