import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';

@Injectable()
export class ProductsService {
  constructor(@InjectModel(Product.name) private readonly products: Model<ProductDocument>) {}
  findAll(categoryId?: string) {
    const filter: Record<string, unknown> = { isActive: true };
    if (categoryId) filter.categoryId = categoryId;
    return this.products.find(filter).populate('categoryId', 'name slug').sort({ createdAt: -1 }).lean();
  }
  async findOne(id: string) {
    const product = await this.products.findById(id).populate('categoryId', 'name slug').lean();
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return product;
  }
  create(dto: CreateProductDto) { return this.products.create(dto); }
  async update(id: string, dto: UpdateProductDto) {
    const product = await this.products.findByIdAndUpdate(id, dto, { new: true, runValidators: true });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return product;
  }
  async remove(id: string) {
    const product = await this.products.findByIdAndDelete(id);
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return { deleted: true };
  }
}
