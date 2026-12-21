# Kiến trúc Collectly Store

> Tài liệu này là **nguồn sự thật duy nhất** về cách tổ chức code. Mọi người (và mọi AI agent) viết code mới phải theo đây.
> Muốn đổi kiến trúc → sửa file này trước trong cùng PR, ghi rõ lý do.

## 1. Tổng quan

| Phần     | Công nghệ                          | Kiến trúc                                    |
| -------- | ---------------------------------- | -------------------------------------------- |
| Backend  | NestJS 11, Mongoose 9, MongoDB     | **Modular Monolith**, mỗi module chia layer  |
| Frontend | Next.js 16 (App Router), React 19  | **Feature-based** (Feature-Sliced rút gọn)   |
| Database | MongoDB (`database/` chứa script)  | Mỗi collection thuộc về đúng **một** module  |

Nguyên tắc chung:

1. **Chia theo nghiệp vụ (domain), không chia theo loại file.** Code của đơn hàng nằm cùng một chỗ, không rải `controllers/`, `services/` toàn cục.
2. **Phụ thuộc chỉ đi một chiều** (xem mục 2.3 và 3.3).
3. **Thứ gì dùng ≥ 2 nơi thì đưa xuống tầng dùng chung**, không copy-paste.
4. **File nhỏ, một trách nhiệm.** Ngưỡng cảnh báo: service > 300 dòng, component > 250 dòng → tách.

---

## 2. Backend — Modular Monolith

### 2.1 Cấu trúc thư mục mục tiêu

```
backend/src/
├── main.ts                    # bootstrap: CORS, prefix /api, ValidationPipe
├── app.module.ts              # chỉ import các module
├── common/                    # HẠ TẦNG dùng chung — KHÔNG chứa nghiệp vụ
│   ├── auth/                  # JwtAuthGuard, AdminGuard, PermissionsGuard, @StaffAccess(), jwt.ts, password.ts (scrypt), @CurrentUser()
│   ├── cloudinary/            # CloudinaryModule/Service: upload, liệt kê (Search API), xoá ảnh (mọi module dùng chung)
│   ├── export/                # csv.ts (CSV có BOM), xlsx.ts (ghi .xlsx), xlsx-reader.ts (đọc .xlsx khi nhập file) — tự đóng gói zip, không thêm thư viện
│   ├── mail/                  # MailService (SMTP) + email-layout
│   ├── mongo/                 # helper hạ tầng Mongo (isDuplicateKey…)
│   ├── query/                 # parsePagination, escapeRegex, parseDate
│   ├── rate-limit/            # FixedWindowRateLimiter (trong bộ nhớ)
│   ├── realtime/              # RealtimeService + GET /api/realtime (Server-Sent Events)
│   └── security/              # sanitize-input, secret-box (mã hoá token lưu DB)
└── <module>/                  # mỗi domain một thư mục
    ├── <module>.module.ts
    ├── <module>.controller.ts         # HTTP layer
    ├── admin-<module>.controller.ts   # (tuỳ chọn) endpoint admin tách riêng
    ├── <module>.service.ts            # use case chính
    ├── <use-case>.service.ts          # use case phụ khi service chính quá lớn
    ├── <external>.client.ts           # gọi API bên ngoài (ViettelPost, SePay…)
    ├── <module>.types.ts              # type nội bộ module
    ├── dto/                           # class-validator DTO cho request
    ├── schemas/                       # Mongoose schema — collection của module này
    └── *.spec.ts                      # unit test cạnh file được test
```

### 2.2 Danh sách module và collection sở hữu

| Module       | Trách nhiệm                                    | Collection sở hữu          |
| ------------ | ---------------------------------------------- | -------------------------- |
| `auth`       | Đăng ký + xác thực email, đăng nhập (Google), quên/đổi mật khẩu; xác thực 2 lớp qua email cho admin/nhân viên (`staff-two-factor.service.ts`, `POST /auth/login/verify-code`, `/auth/login/resend-code`) | `email_verifications`, `login_challenges` |
| `users`      | Hồ sơ, sổ địa chỉ; admin: khách hàng (khoá/mở), nhân viên + phân quyền, sửa thông tin + đặt lại mật khẩu nhân viên | `users`  |
| `settings`   | Cài đặt chung (`GET/PUT /admin/settings`, chỉ admin): ngưỡng + cảnh báo sắp hết hàng, phút giữ đơn chờ chuyển khoản, bật xác thực 2 lớp. `StoreSettingsService.get()` có cache 30 giây, export cho module khác | `store_settings` |
| `categories` | CRUD danh mục 2 cấp, ảnh danh mục              | `categories`               |
| `brands`     | CRUD thương hiệu, logo                         | `brands`                   |
| `products`   | CRUD sản phẩm, biến thể, thông số, tìm kiếm/lọc/gợi ý, sản phẩm liên quan; admin (`product-admin.service.ts`): danh sách phân trang + lọc tồn kho, thao tác hàng loạt, nhân bản, tìm phiên bản theo tên/SKU | `products` |
| `catalog`    | Xoá danh mục/thương hiệu/sản phẩm có kiểm ràng buộc, xoá hàng loạt; xuất/nhập Excel sản phẩm (`catalog-transfer.service.ts`, `product-sheet.ts`: cập nhật giá, tồn kho, giá vốn theo SKU) | — |
| `inventory`  | Trừ/hoàn kho nguyên tử, điều chỉnh kho, nhật ký kho, cảnh báo sắp hết hàng (thông báo + email nhân viên khi vừa xuống tới ngưỡng / về 0; job `low-stock-digest.service.ts` gửi bản tóm tắt tồn kho thấp mỗi 24 giờ); giá vốn bình quân gia quyền (`inventory-cost.service.ts`, `cost.ts`) | `inventory_logs`, `inventory_costs`, `inventory_alert_states` |
| `purchasing` | Nhà cung cấp, phiếu nhập kho (`/admin/suppliers`, `/admin/stock-receipts`, quyền `inventory`): nhập hàng cộng kho qua `InventoryService` và cập nhật giá vốn | `suppliers`, `stock_receipts` |
| `media`      | `POST /media/images` — upload ảnh của khách (review, chat, đổi trả); thư viện ảnh admin `GET/POST/DELETE /admin/media` (liệt kê ảnh Cloudinary theo thư mục, tải vào `collectly-store/library`, chỉ admin được xoá) | — (đọc thẳng Cloudinary) |
| `locations`  | Tra cứu Tỉnh/TP, Phường/Xã (ViettelPost)       | — (cache bộ nhớ)           |
| `shipping`   | Tính cước, cấu hình ViettelPost, quy tắc miễn phí vận chuyển | `shipping_settings`, `shipping_rules` |
| `cart`       | Giỏ hàng, áp mã giảm giá                       | `carts`                    |
| `wishlist`   | Sản phẩm yêu thích                             | `wishlists`                |
| `coupons`    | Mã giảm giá + lượt dùng                        | `coupons`, `coupon_usages` |
| `orders`     | Đặt đơn, thanh toán của đơn, huỷ, xử lý/vận đơn, theo dõi, đối soát, job hết hạn, admin đơn hàng (tạo đơn thủ công, sửa đơn, hoàn tiền một phần, nhận tại cửa hàng) | `orders` |
| `payments`   | `POST /payments` (QR SePay / COD), webhook SePay, giao dịch & gán thủ công | `webhook_logs`, `payment_settings` (tài khoản nhận tiền + khoá webhook mã hoá, admin `GET/PUT /admin/payments/settings`, DB ưu tiên hơn env) |
| `refunds`    | Khoản hoàn tiền (huỷ đơn đã trả, trả hàng, chuyển thừa/trễ, hoàn thủ công `manual`, điều chỉnh khi sửa đơn `adjustment`) | `refunds`         |
| `returns`    | Yêu cầu đổi/trả hàng                           | `return_requests`          |
| `reviews`    | Đánh giá sản phẩm, kiểm duyệt, phản hồi        | `reviews`                  |
| `notifications` | Thông báo web (+ email) cho khách và nhân viên | `notifications`         |
| `chat`       | Chat khách ↔ nhân viên, giờ hỗ trợ, trả lời tự động | `conversations`, `chat_messages` |
| `banners`    | Banner trang chủ                               | `banners`                  |
| `store-profile` | Thông tin người bán in trên hóa đơn (`GET /store-profile`, admin `PUT /admin/store-profile`), thuế suất GTGT in trên hóa đơn (`vatRate`: không ghi / 0 / 5 / 8 / 10%) | `store_profiles` |
| `invoices`   | Hóa đơn bán hàng: phát hành (số liên tục, chụp nội dung), gửi email, huỷ; tự phát hành + gửi khi đã thu tiền (`issueAndSendForOrder` gọi từ `payments`, job `invoice-auto.service.ts` cho COD); gọi `OrderLookupService`, `StoreProfileService`, `UsersService` | `invoices` |
| `store-shelves` | Kệ sản phẩm trang Cửa Hàng (admin chọn sản phẩm, thẻ quảng bá nhúng với `position`, thứ tự, ẩn hiện) + 3 section cố định của trang danh mục (`category-sections.ts` / `category-store.service.ts`: tất cả, mới nhất, nổi bật = sản phẩm `isFeatured`), gọi `ProductsService`, `CategoriesService` | `store_shelves` |
| `campaigns`  | Chiến dịch thông báo khuyến mãi (hẹn giờ, web/email) | `campaigns`          |
| `reports`    | Dashboard (gồm lãi gộp theo giá vốn), thống kê, xuất Excel/CSV; xuất Excel khách hàng `GET /admin/customer-export` (quyền `customers`) | — (đọc qua service export) |
| `nav-badges` | `GET /admin/nav-badges` (mọi nhân viên): số việc cần xử lý cho huy hiệu đỏ ở menu quản trị — đơn chờ xử lý, trả hàng chờ duyệt, tồn kho sắp hết, chat chưa đọc, đánh giá chưa phản hồi, giao dịch SePay chưa khớp, hoàn tiền chờ chuyển, COD chưa đối soát. Chỉ đếm mục mà tài khoản có quyền; mỗi mục lấy từ method `count…()` của module sở hữu dữ liệu | — |
| `audit`      | Nhật ký thao tác admin/nhân viên (interceptor) | `activity_logs`            |

Module `orders` là mẫu "service chia theo use case":

| File | Trách nhiệm |
| ---- | ----------- |
| `orders.service.ts` | Use case phía khách: `quote`, `create` (+ uỷ quyền `preparePayment`/`getPaymentStatus`) |
| `order-payment.service.ts` | Cấp lại thông tin thanh toán, đổi sang COD, tra trạng thái thanh toán công khai |
| `order-pricing.service.ts` | Tạm tính, giảm giá, phí ship (gọi `order-items` + `order-shipping-quote` + `coupons`) |
| `customer-orders.service.ts`, `order-cancellation`, `order-fulfillment`, `order-waybill`, `order-tracking`, `order-transitions` | Đơn của tôi, huỷ đơn, xác nhận/giao hàng, vận đơn ViettelPost, webhook hành trình, đổi trạng thái nguyên tử |
| `order-lookup.service.ts` / `order-analytics.service.ts` | Truy vấn chỉ đọc export cho `reviews`, `returns`, `chat`, `campaigns` / `reports` |
| `order-items.service.ts` | Dựng dòng hàng từ giỏ: kiểm sản phẩm/SKU/tồn kho/giá, tính tạm tính |
| `order-shipping-quote.service.ts` | Tính lại phí ship phía server |
| `order-code.ts` + `order-code.service.ts` | Sinh mã đơn (hàm thuần, có spec) + retry khi trùng |
| `order-reconciliation.service.ts` | Đổi trạng thái thanh toán nguyên tử: `markPaid`, `flagForManualReview`, `expire…` (export cho `payments`) |
| `order-expiration.service.ts` | Job nền hết hạn đơn |
| `cod-reconciliation.service.ts` / `admin-cod.controller.ts` | Đối soát tiền thu hộ ViettelPost của đơn COD đã giao (`/admin/cod`, quyền `payments`) |
| `admin-orders.service.ts` / `.controller.ts` | Danh sách đơn cho admin (lọc theo kênh bán), đổi trạng thái; `order-bulk.service.ts`: xác nhận / huỷ / xoá hàng loạt |
| `order-waybill.service.ts` + `order-waybill-export.service.ts` + `waybill-sheet.ts` | "Tạo vận đơn" **không gọi ViettelPost**: đơn chuyển `awaiting_pickup` với `shipment.exportStatus = pending` (kèm khối lượng/kích thước/dịch vụ khai lúc tạo) và vào hàng đợi file Excel; `GET /admin/orders/waybills/pending`, `POST /waybills/export` (tải .xlsx đúng các đơn đã chọn), `POST /waybills/exported` (xác nhận đã import → `exported`, đơn rời hàng đợi), `PATCH /:id/tracking-code` (dán mã ViettelPost cấp sau khi import → theo dõi hành trình). Cột file ở `waybill-sheet.ts` (hàm thuần). Vận đơn tạo bằng API cũ (có `trackingCode`, không có `exportStatus`) vẫn huỷ qua `ShipmentsService.cancel` |
| `order-deletion.service.ts` | Xoá hẳn đơn (`DELETE /admin/orders/:id`, `POST /admin/orders/bulk/delete`, **chỉ admin**): chỉ đơn `cancelled` chưa nhận tiền (`paymentStatus` ≠ paid, `receivedAmount` = 0) và chưa có khoản hoàn tiền; điều kiện nằm trong lệnh `deleteOne` để nguyên tử |
| `order-manual.service.ts` + `manual-order.ts` | Nhân viên tạo đơn thủ công (điện thoại, Zalo, tại cửa hàng…): tìm khách / phiên bản, báo giá, giao tận nơi hoặc nhận tại cửa hàng (`deliveryMethod: 'pickup'`, không phí ship, không vận đơn) |
| `order-edit-planner.service.ts` + `order-edit.ts` / `order-editing.service.ts` | Sửa đơn khi chưa "Đang giao" (khách: người nhận/địa chỉ/ghi chú; nhân viên: thêm sản phẩm, giảm giá, phí ship, hình thức nhận): tính trước (không ghi) rồi áp dụng — trừ/hoàn kho phần chênh, huỷ vận đơn đã tạo, ghi đè có điều kiện theo `updatedAt`, tổng giảm của đơn đã trả → khoản hoàn `adjustment` |
| `order-refunds.service.ts` + `order-money.ts` / `admin-order-refunds.controller.ts` | Hoàn tiền thủ công / một phần (`GET/POST /admin/orders/:id/refunds`, quyền `payments`), không vượt số đã thu trừ số đã hoàn |
| `order-costs.ts` | `withoutCosts` / `itemsWithoutCosts`: bỏ giá vốn khỏi dữ liệu đơn trả cho khách và cho nhân viên chỉ có quyền `orders` |

Sơ đồ phụ thuộc hiện tại (mũi tên = "import module / gọi service"):

```
payments ──► orders ──► products ──► categories, brands, settings
   │            ├──► inventory ──► products, settings, notifications
   │            ├──► coupons, cart, notifications, refunds, users, settings
   │            └──► shipping ──► locations
   └──► refunds
returns ──► orders (OrderLookupService), refunds, inventory
reviews, chat, campaigns ──► orders (OrderLookupService), users, notifications
reports ──► orders (OrderAnalyticsService), products, users, payments, store-profile, settings
catalog ──► categories, brands, products (ProductAdminService), orders, inventory (tồn kho / giá vốn khi nhập Excel)
purchasing ──► products, inventory (cộng kho + giá vốn khi nhập hàng)
auth ──► users, settings (bật xác thực 2 lớp)
store-shelves ──► products (findActiveByIds / findByIds / findActiveInCategories), categories (findByIdOrNull / findAll)
settings ──► users (chỉ để PermissionsGuard) — settings không gọi module nghiệp vụ nào khác
nav-badges ──► orders, returns, inventory, chat, reviews, payments, refunds, users (chỉ đọc, gọi các method count)
mọi module có route bảo vệ ──► users (PermissionsGuard cần UsersService)
```

Thêm domain mới (giỏ hàng, đánh giá…) → tạo module mới, **không** nhét vào module có sẵn.

### 2.3 Quy tắc phụ thuộc giữa các layer

```
Controller ──► Service ──► Mongoose Model (của chính module)
                  │
                  ├──► Service của module KHÁC (phải được export)
                  ├──► *.client.ts (API ngoài)
                  └──► common/*
```

- **Controller**: chỉ khai báo route, guard, nhận DTO, gọi **một** method service, trả kết quả. Không có `if` nghiệp vụ, không truy cập Model.
- **Service**: chứa toàn bộ nghiệp vụ. Ném `HttpException` của Nest (`NotFoundException`, `ConflictException`…) với message tiếng Việt cho người dùng.
- **Model**: chỉ inject Model của collection **mà module mình sở hữu**.
  - ❌ `PaymentsService` inject `Model<Product>` để đọc/sửa sản phẩm.
  - ✅ `ProductsModule` export `ProductsService`, `PaymentsService` gọi `productsService.findActiveByIds()` / `productsService.decreaseStock()`.
- **Client** (`*.client.ts`): gói gọn `fetch` tới hệ thống ngoài, xử lý header/token/timeout, trả type rõ ràng. Service không gọi `fetch` trực tiếp.
- **common/** không được import từ module nghiệp vụ nào.
- Không tạo vòng phụ thuộc giữa module. Nếu A cần B và B cần A → tách phần chung ra module thứ ba.

### 2.4 Quy ước code backend

- **DTO**: mọi `@Body()` / `@Query()` phải là class DTO có decorator `class-validator`. Không nhận `any` hay object tự do.
- **Auth**: route cần đăng nhập dùng `@UseGuards(JwtAuthGuard)`. Route quản trị dùng `@StaffAccess(permission?)` (gộp `JwtAuthGuard` + `PermissionsGuard`):
  `@StaffAccess()` = chỉ admin; `@StaffAccess('orders')` = admin hoặc nhân viên có quyền `orders`; `@StaffAccess('any')` = mọi nhân viên.
  Danh sách quyền ở `common/auth/permissions.ts` (frontend giữ bản sao ở `features/admin/shell/admin-permissions.ts`). Lấy user hiện tại qua `@CurrentUser()`, không đọc `req.user` rải rác.
- **Realtime**: đẩy sự kiện qua `RealtimeService.publishToUser/publishToStaff` (SSE, `GET /api/realtime?token=`). Không thêm Socket.io.
- **Config**: đọc biến môi trường qua `ConfigService`, không dùng `process.env` trong service. Biến mới phải thêm vào `backend/.env.example` (giá trị rỗng, không commit secret).
  Ngoại lệ được chấp nhận: `main.ts` (bootstrap, trước khi có DI) và `common/auth/jwt.ts` (hàm thuần dùng bởi guard).
- **Tiền**: lưu số nguyên VND, kiểm `Number.isSafeInteger`. Không dùng số thực.
- **Thao tác cần nguyên tử** (trừ tồn kho, đổi trạng thái đơn): dùng update có điều kiện, ví dụ `updateOne({ _id, 'variants.sku': sku, 'variants.stock': { $gte: qty } }, { $inc: { 'variants.$.stock': -qty } })` và kiểm `modifiedCount`.
- **Upload ảnh**: chỉ qua `common/cloudinary`. Không copy logic `upload_stream` vào module.
- **Test**: service có nghiệp vụ phải có `*.service.spec.ts`, mock Model và client ngoài.
  Logic thuần (parse, verify chữ ký…) tách ra file riêng không phụ thuộc Nest để test dễ, ví dụ `payments/sepay-payload.ts`.
- **Job nền** (`setInterval`): đặt trong service riêng `*-expiration.service.ts` / `*.job.ts`, không nhét vào service xử lý request.
- **Format**: Prettier của backend (`singleQuote`, `trailingComma: all`). Chạy `npm run format` và `npm run lint` trước khi commit.

### 2.5 Mẫu tham khảo

```ts
// orders.controller.ts — controller mỏng
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: TokenPayload) {
    return this.orders.create(dto, user.sub);
  }
}
```

```ts
// orders.module.ts — import module khác, không import schema của module khác
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
    ProductsModule,   // dùng ProductsService đã export
    ShippingModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
```

---

## 3. Frontend — Feature-based

### 3.1 Cấu trúc thư mục mục tiêu

```
frontend/src/
├── app/                       # ROUTING ONLY
│   └── <route>/page.tsx       # import 1 component từ features/ và render, không logic
├── features/                  # mỗi nghiệp vụ một thư mục
│   └── <feature>/
│       ├── api.ts             # hàm gọi backend, dùng lib/api — KHÔNG fetch trực tiếp
│       ├── types.ts           # type cho dữ liệu của feature
│       ├── hooks/             # useXxx.ts: state, effect, gọi api
│       ├── components/        # component con của feature
│       └── <feature>-page.tsx # component gốc mà app/ render
├── components/                # UI dùng chung toàn site (header, footer, feedback, ui/*)
└── lib/                       # tiện ích không phụ thuộc feature
    ├── api.ts                 # HTTP client DUY NHẤT: api / paymentApi / publicPaymentApi / uploadFile
    ├── auth-storage.ts        # getToken / getStoredUser / saveSession / clearSession
    └── format.ts              # money (định dạng VND)
```

Feature hiện có: `admin`, `auth`, `cart`, `categories`, `chat`, `home`, `invoices` (type + api hóa đơn của khách; admin ở `admin/invoices`), `locations`, `notifications`, `orders`, `payments`, `policies` (trang chính sách tĩnh `/chinh-sach/<slug>`), `products`, `refunds`, `returns`, `reviews`, `shipping`, `store-profile` (type + api thông tin người bán; màn sửa ở `admin/store-profile`), `store` (trang Cửa Hàng `/cua-hang` và trang danh mục `/cua-hang/[slug]` cùng bố cục — `category-store-page.tsx` hiện 3 section cố định từ `GET /store-shelves/categories/<id>` (tất cả các phiên bản = thẻ "Mua" / sản phẩm mới nhất và nổi bật = thẻ sản phẩm kiểu phụ kiện `recommend`; nổi bật = sản phẩm tích "nổi bật" trong form sản phẩm; section rỗng bị ẩn), `shelf-cards.ts` vẽ theo `cardStyle` (thẻ Mua / thẻ lớn ảnh bìa / thẻ nhỏ) và gán `anchor` cho menu mục `StoreSectionNav` (bấm chỉ cuộn, không ghi `#` lên URL); hàng danh mục lấy từ database qua `categories/api.ts`; kệ mẫu tĩnh `store-showcase.ts`; trên `/cua-hang` kệ từ `GET /store-shelves` (admin quản lý ở `/admin/store-shelves`) thay lần lượt kệ mẫu qua `mergeShelves`, thẻ quảng bá chèn theo `position` qua `placeShelfCards` (hàm thuần trong `store/types.ts`, form admin dùng lại), ảnh `public/apple-store` chỉ dùng local), `users`, `wishlist`.

`lib/` hiện có: `api.ts` (thêm `ApiError`, `errorText`, `uploadImage`, `downloadFile`, `realtimeUrl`), `auth-storage.ts`, `browser-storage.ts`, `format.ts` (`money`, `formatDate`, `formatDateTime`, `timeAgo`, `toDateInput`),
`use-api-query.ts` (`useApiQuery(key, fetcher)` — tải dữ liệu đúng quy ước effect), `use-debounced-value.ts` (`useDebouncedValue` — ô tìm kiếm, xem trước tiền trễ vài trăm ms), `use-session.ts`, `realtime.ts` (`useRealtime(type, handler)` — một `EventSource` dùng chung), `message-list.ts` (gộp tin nhắn chat), `chat-events.ts` (`requestOpenChat()` — phát sự kiện `collectly-open-chat` để feature khác mở khung chat mà không import `chat`).

`features/admin/` tổ chức như sau:

```
admin/
├── admin-shell.tsx        # khung trang admin (chỉ ghép các phần trong shell/), lọc menu theo quyền
├── shell/                 # admin-navigation.ts (menu + quyền từng mục), admin-permissions.ts, sidebar, mobile nav, topbar,
│                          #   chuông thông báo, hooks/useAdminGuard (cho phép admin + staff), useAdminAccess
├── components/            # UI KIT ADMIN dùng chung: AdminPageHeader, AdminAlert, AdminTable/Td, StatusTabs, AdminToolbar,
│                          #   AdminModal, PromptModal, AdminField, AdminBadge, MetaBox, Pagination, SlideOver, form-styles.ts,
│                          #   VariantSearchBox (ô tìm phiên bản theo tên/SKU để thêm dòng hàng) — màn mới phải dùng lại, không tự vẽ lại
├── hooks/                 # useAdminList (lọc + phân trang + toQuery), useAdminAction (busy + thông báo), useConfirm,
│                          #   useVariantSearch (tìm phiên bản có trễ, dùng với VariantSearchBox)
└── <màn>/                 # orders (+ tạo đơn `/admin/orders/new`, sửa đơn `/admin/orders/edit?id=`), returns, payments (giao dịch + hoàn tiền),
    │                      #   products (danh sách phân trang server, hàng loạt, nhân bản, Excel), categories, brands, inventory (+ giá vốn),
    │                      #   purchasing (nhà cung cấp, phiếu nhập `/admin/stock-receipts`), settings (Cài đặt chung),
    │                      #   reviews, coupons, banners, store-shelves, campaigns, media (thư viện ảnh + `LibraryPickButton`/`MediaPickerModal`
    │                      #   để form khác chọn ảnh), shipping, chat, users (khách hàng + nhân viên),
    │                      #   reports (dashboard + báo cáo), activity-logs, cod (đối soát COD)
    ├── api.ts             # API của màn đó (mỗi màn một file, không dồn vào một admin/api.ts)
    ├── admin-<màn>.tsx    # component gốc: chỉ gọi hook + ghép components
    ├── hooks/             # useAdminXxx (tải dữ liệu, thao tác), useXxxForm…
    ├── components/        # bảng, toolbar, form, drawer…
    └── *.ts               # logic thuần: types, *-model.ts (map dữ liệu ↔ form), *-validation.ts, *-utils.ts, *-labels.ts
```

Mẫu tham khảo đúng kiến trúc:
- `features/payments/` — `checkout-page.tsx` chỉ ghép `hooks/` (`useCheckoutData`, `useAddressForm`, `useShippingQuote`, `useOrderSubmission`) với `components/`.
- `features/admin/products/` — form phức tạp: `useProductForm` + `product-form-model.ts` / `product-form-validation.ts` (thuần) + mỗi khối UI một component (`variant-item`, `variant-options-editor`, `variant-image-gallery`…). Biến thể sửa theo kiểu `variant` + `onChange(variant)`, phép biến đổi nằm trong `variant-utils.ts`.
- `features/admin/orders/` — danh sách có lọc/tìm/phân trang: `useAdminOrders` + `OrderFilters` / `OrdersTable`; chi tiết đơn là trang riêng `AdminOrderDetail` (`/admin/orders/detail?id=`, link qua `adminOrderPath()`).

`components/invoice-sheet.tsx` (hóa đơn bán hàng) dùng chung cho `orders` và `admin/invoices`. Trang admin cần tham số thì dùng query (`/admin/orders/invoice?id=`), không dùng route động vì `AdminShell` không prerender được với `[id]`.

UI dùng chung toàn site (trang khách) ở `components/`: `site-header`, `site-footer`, `feedback` (`ErrorMessage`, `LoadingMessage`), `empty-state`, `page-heading`, `ui/file-field` (ô chọn tệp: nút rõ ràng + tên tệp đã chọn — không dùng `<input type="file">` trần ở trang khách).
Trang ghép component của nhiều feature thì ghép ở `app/`, không để feature này import component của feature kia. Trang chủ (`features/home/home-page.tsx`) nằm trọn trong `home`: ô giới thiệu lấy từ banner (`home/api.ts`), chưa có banner thì dùng ô trưng bày tĩnh `showcase.ts`; băng chuyền cuối trang dùng slide tĩnh `gallery-showcase.ts` (ảnh trong `src/images`, chỉ dùng local).

### 3.2 Quy ước code frontend

- **`app/`**: `page.tsx` chỉ render component feature. Metadata/layout được phép ở đây; logic thì không.
- **Đường dẫn trang khách** bằng tiếng Việt không dấu, nối bằng gạch ngang: `/cua-hang`, `/cua-hang/[slug]` (trang danh mục theo slug, vd `/cua-hang/mac`; tạo link bằng `categoryPath()` trong `categories/types.ts`), `/dang-ky`, `/dang-nhap`, `/quen-mat-khau`, `/xac-thuc-email`, `/san-pham/[id]` (chi tiết sản phẩm; **không có trang danh sách `/san-pham`** — duyệt sản phẩm chỉ qua `/cua-hang`, `/san-pham` chuyển hướng về `/cua-hang` trong `next.config.ts`; ô tìm kiếm header mở thẳng trang chi tiết), `/danh-muc`, `/gio-hang`, `/dat-hang`, `/thanh-toan/[orderId]`,
  `/tai-khoan` (`/dia-chi`, `/don-hang`, `/don-hang/[id]`, `/doi-tra`, `/doi-tra/tao-moi`, `/hoan-tien`, `/yeu-thich`, `/thong-bao`, `/doi-mat-khau`, `/da-xem`), `/tai-khoan/don-hang/[id]/hoa-don`, `/chinh-sach/[slug]`. `/doi-tra` và `/hoan-tien` vẫn còn route (link trong thông báo cũ) nhưng đã bỏ khỏi menu tài khoản, footer, chi tiết đơn và trang sản phẩm. Trang quản trị giữ `/admin/...`.
  Đổi đường dẫn thì thêm cặp cũ → mới vào `LEGACY_ROUTES` trong `frontend/next.config.ts` (link cũ còn lưu trong thông báo/email/banner) và sửa link backend sinh ra (email, thông báo).
- **Gọi API**: luôn qua `features/<x>/api.ts` → `lib/api.ts`. Không viết `fetch(...)` trong component hay hook; không tự tính lại `API_URL`.
- **Token / user đăng nhập**: chỉ qua `lib/auth-storage.ts`. Không gọi `localStorage.getItem("collectly-token")` trực tiếp ở nơi khác. Đổi trạng thái đăng nhập thì phát sự kiện `collectly-auth-change`.
- **State & side effect**: đặt trong custom hook (`hooks/useXxx.ts`). Component chỉ nhận dữ liệu và callback rồi hiển thị.
  Một component có > ~8 `useState` là dấu hiệu phải tách hook.
- **`"use client"`**: chỉ thêm vào component thật sự cần state/effect/browser API.
- **Type**: khai báo trong `types.ts` của feature. Type dùng nhiều feature → để ở feature sở hữu dữ liệu, feature khác `import type` từ đó.
- **Thông báo lỗi/loading**: dùng `ErrorMessage`, `LoadingMessage` trong `components/feedback.tsx`. Text hiển thị bằng tiếng Việt.
- **Styling**:
  - Trang khách hàng: class ngữ nghĩa trong `app/globals.css` (`page-shell`, `button button-primary`, `feedback`…).
    Font: `--font-ui` (SF Pro của hệ thống trên máy Apple, nơi khác dùng Inter nạp bằng `next/font/google` trong `app/layout.tsx`, biến `--font-inter`).
  - Trang admin (`features/admin/**`): Tailwind utility.
  - Trong một feature chỉ dùng một cách; theo style đang có xung quanh.
- **Format**: JSX mỗi phần tử một dòng hợp lý, không dồn cả form lên một dòng. Cấu hình Prettier ở `frontend/.prettierrc` (nháy kép, 120 cột). Chạy `npm run lint` trước khi commit.
- **Effect tải dữ liệu**: không gọi `setState` đồng bộ trong `useEffect` (React Compiler lint báo lỗi). Gọi API trong effect với cờ `active`; trạng thái "đang tải" suy ra từ việc dữ liệu đã tải có khớp bộ lọc hiện tại hay chưa, làm mới bằng `reloadToken` (xem `admin/orders/hooks/useAdminOrders.ts`).
- **Ref**: không trả object chứa `useRef` từ hook rồi truyền nguyên object xuống component — React Compiler coi cả object là ref và báo "Cannot access refs during render". Destructure và truyền ref thành prop riêng (xem `admin/categories/components/category-form.tsx`).
- **Logic thuần** (map dữ liệu API ↔ state form, validate, biến đổi danh sách) đặt trong file `.ts` không phụ thuộc React để dễ đọc và dễ test.
- **Next.js 16** có breaking change: đọc `frontend/AGENTS.md` và `node_modules/next/dist/docs/` trước khi dùng API Next.

### 3.3 Quy tắc phụ thuộc frontend

```
app/  ──►  features/  ──►  components/, lib/
```

- `features/A` **không import** từ `features/B`, ngoại trừ:
  - `import type` và `api.ts` của feature sở hữu dữ liệu (ví dụ `admin` dùng type từ `products`, `admin/shipping` gọi `locations/api`);
  - hằng số nhãn và hàm thuần nằm trong `types.ts` của feature sở hữu dữ liệu (ví dụ `RETURN_STATUS_LABELS`, `formatAddress`) — để nhãn hiển thị thống nhất giữa trang khách và trang admin. Không import component/hook của feature khác.
- Ghép nhiều feature trên một trang thì ghép ở `app/` bằng slot (header nhận `links`/`actions`, `ProductDetail` nhận `reviews`).
- `components/` và `lib/` **không import** từ `features/`.

---

## 4. Thêm một chức năng mới — checklist

1. Xác định nó thuộc module/feature nào (bảng 2.2, mục 3.1). Không có → tạo mới.
2. **Backend**: schema (nếu có collection mới) → DTO → service + spec → controller → đăng ký trong `*.module.ts` → (module mới) thêm vào `app.module.ts`.
3. Biến môi trường mới → `backend/.env.example`.
4. **Frontend**: `types.ts` → `api.ts` → hook → component → `app/<route>/page.tsx`.
5. Chạy: backend `npm run lint && npm test && npm run build`; frontend `npm run lint && npx tsc --noEmit`.
6. Cập nhật `PROJECT_OVERVIEW.md` (đã làm, file thay đổi, kết quả kiểm tra, việc tồn đọng).

---

## 5. Nợ kỹ thuật đã biết (code hiện tại CHƯA đúng kiến trúc)

Danh sách này để biết đâu là code cũ, **không phải mẫu để bắt chước**. Khi sửa vào các chỗ này, ưu tiên đưa về đúng kiến trúc; nếu thay đổi lớn thì làm thành PR riêng.

| Vị trí | Vấn đề | Hướng xử lý |
| ------ | ------ | ----------- |
| Rate limit, job hết hạn đơn, job gửi chiến dịch | Lưu trong bộ nhớ (`Map`, `setInterval`) | Chấp nhận khi chạy 1 instance; khi scale chuyển sang `@nestjs/throttler` + Redis, job có khoá |
| Realtime (`common/realtime`) | SSE trong bộ nhớ thay cho Socket.io (không thêm thư viện) | Đủ cho 1 instance; khi scale cần Redis pub/sub |
| Xuất / nhập Excel | `.xlsx` tự ghi/đọc trong `common/export` (không thêm thư viện): chỉ ô chữ/số, định dạng cơ bản, đọc sheet đầu tiên | Thêm thư viện xlsx nếu cần công thức, nhiều sheet, định dạng phức tạp |
| Đặt hàng / hoàn kho | Không dùng transaction Mongo (standalone không hỗ trợ); mỗi bước là update có điều kiện, lỗi giữa chừng thì bù trừ (hoàn kho, trả lượt mã) | Dùng transaction khi chạy replica set |
| Backend `common/` | Chưa có validate env lúc khởi động, global exception filter, health check | Thêm `common/config` (validationSchema), `common/filters`, `GET /api/health` |
| Phiên đăng nhập (JWT) | Đặt lại mật khẩu / đổi email nhân viên không làm phiên cũ hết hạn (chỉ khoá tài khoản mới chặn ngay vì guard đọc trạng thái từ DB) | Thêm `tokenVersion` vào `users`, ghi vào JWT và kiểm trong guard |
