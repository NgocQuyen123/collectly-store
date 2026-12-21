import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrdersModule } from '../orders/orders.module';
import { StoreProfileModule } from '../store-profile/store-profile.module';
import { UsersModule } from '../users/users.module';
import {
  AdminInvoicesController,
  InvoicesController,
} from './invoices.controller';
import { InvoiceAutoService } from './invoice-auto.service';
import { InvoicesService } from './invoices.service';
import { Invoice, InvoiceSchema } from './schemas/invoice.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Invoice.name, schema: InvoiceSchema }]),
    OrdersModule,
    StoreProfileModule,
    UsersModule,
  ],
  controllers: [InvoicesController, AdminInvoicesController],
  providers: [InvoicesService, InvoiceAutoService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
