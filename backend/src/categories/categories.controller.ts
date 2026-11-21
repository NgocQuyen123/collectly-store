import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Get() findAll() { return this.categories.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.categories.findOne(id); }
  @Post() @UseGuards(JwtAuthGuard, AdminGuard) create(@Body() dto: CreateCategoryDto) { return this.categories.create(dto); }
  @Patch(':id') @UseGuards(JwtAuthGuard, AdminGuard) update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) { return this.categories.update(id, dto); }
  @Delete(':id') @UseGuards(JwtAuthGuard, AdminGuard) remove(@Param('id') id: string) { return this.categories.remove(id); }
}
