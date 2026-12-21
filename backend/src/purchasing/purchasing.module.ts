import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import {
  StockReceiptsController,
  SuppliersController,
} from './purchasing.controller';
import {
  StockReceipt,
  StockReceiptSchema,
} from './schemas/stock-receipt.schema';
import { Supplier, SupplierSchema } from './schemas/supplier.schema';
import { StockReceiptsService } from './stock-receipts.service';
import { SuppliersService } from './suppliers.service';

/** Nhập hàng: nhà cung cấp + phiếu nhập kho (cộng kho, giá vốn qua `InventoryService`). */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Supplier.name, schema: SupplierSchema },
      { name: StockReceipt.name, schema: StockReceiptSchema },
    ]),
    InventoryModule,
    ProductsModule,
    UsersModule,
  ],
  controllers: [SuppliersController, StockReceiptsController],
  providers: [SuppliersService, StockReceiptsService],
})
export class PurchasingModule {}
