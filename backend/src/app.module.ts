import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { BannersModule } from './banners/banners.module';
import { BrandsModule } from './brands/brands.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { CartModule } from './cart/cart.module';
import { CatalogModule } from './catalog/catalog.module';
import { CategoriesModule } from './categories/categories.module';
import { ChatModule } from './chat/chat.module';
import { MailModule } from './common/mail/mail.module';
import { RealtimeModule } from './common/realtime/realtime.module';
import { CouponsModule } from './coupons/coupons.module';
import { InventoryModule } from './inventory/inventory.module';
import { InvoicesModule } from './invoices/invoices.module';
import { LocationsModule } from './locations/locations.module';
import { MediaModule } from './media/media.module';
import { NavBadgesModule } from './nav-badges/nav-badges.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { ProductsModule } from './products/products.module';
import { PurchasingModule } from './purchasing/purchasing.module';
import { RefundsModule } from './refunds/refunds.module';
import { ReportsModule } from './reports/reports.module';
import { ReturnsModule } from './returns/returns.module';
import { ReviewsModule } from './reviews/reviews.module';
import { SettingsModule } from './settings/settings.module';
import { ShippingModule } from './shipping/shipping.module';
import { StoreProfileModule } from './store-profile/store-profile.module';
import { StoreShelvesModule } from './store-shelves/store-shelves.module';
import { UsersModule } from './users/users.module';
import { WishlistModule } from './wishlist/wishlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri:
          config.get<string>('MONGODB_URI') ||
          'mongodb://127.0.0.1:27017/collectly-store',
      }),
    }),
    MailModule,
    RealtimeModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    BrandsModule,
    ProductsModule,
    CatalogModule,
    InventoryModule,
    LocationsModule,
    ShippingModule,
    CouponsModule,
    CartModule,
    WishlistModule,
    NotificationsModule,
    RefundsModule,
    OrdersModule,
    InvoicesModule,
    PaymentsModule,
    ReturnsModule,
    ReviewsModule,
    ChatModule,
    BannersModule,
    StoreShelvesModule,
    StoreProfileModule,
    CampaignsModule,
    ReportsModule,
    SettingsModule,
    PurchasingModule,
    MediaModule,
    AuditModule,
    NavBadgesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
