import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Category, CategoryDocument } from './schemas/category.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(@InjectModel(Category.name) private readonly categories: Model<CategoryDocument>) {}
  findAll() { return this.categories.find().sort({ order: 1, name: 1 }).lean(); }
  async findOne(id: string) {
    const category = await this.categories.findById(id).lean();
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return category;
  }
  async create(dto: CreateCategoryDto) {
    try {
      return await this.categories.create(dto);
    } catch (error) {
      this.handleWriteError(error);
    }
  }
  async update(id: string, dto: UpdateCategoryDto) {
    try {
      const category = await this.categories.findByIdAndUpdate(id, dto, { new: true, runValidators: true });
      if (!category) throw new NotFoundException('Không tìm thấy danh mục');
      return category;
    } catch (error) {
      this.handleWriteError(error);
    }
  }
  private handleWriteError(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new ConflictException('Slug danh mục đã tồn tại');
    }
    throw error;
  }
  async remove(id: string) {
    const category = await this.categories.findByIdAndDelete(id);
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return { deleted: true };
  }
}
