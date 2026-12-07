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
│   ├── auth/                  # JwtAuthGuard, AdminGuard, jwt.ts, @CurrentUser()
│   ├── cloudinary/            # CloudinaryModule/Service: upload ảnh (products, categories dùng chung)
│   ├── mongo/                 # helper hạ tầng Mongo (isDuplicateKey…)
│   └── rate-limit/            # FixedWindowRateLimiter (trong bộ nhớ)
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
| `auth`       | Đăng ký, đăng nhập, quên mật khẩu (OTP, SMTP)  | — (dùng `users` qua service) |
| `users`      | Hồ sơ, địa chỉ, quản lý tài khoản (admin)      | `users`                    |
| `categories` | CRUD danh mục, ảnh danh mục                    | `categories`               |
| `products`   | CRUD sản phẩm, biến thể (SKU, giá, tồn kho)    | `products`                 |
| `locations`  | Tra cứu Tỉnh/TP, Phường/Xã (ViettelPost)       | — (cache bộ nhớ)           |
| `shipping`   | Tính cước vận chuyển (ViettelPost)             | —                          |
| `orders`     | Tạo đơn (kiểm kho, tính tiền, phí ship), cấp mã thanh toán, trạng thái, job hết hạn đơn, đối soát, admin đơn hàng | `orders` |

Module `orders` là mẫu "service chia theo use case":

| File | Trách nhiệm |
| ---- | ----------- |
| `orders.service.ts` | Use case phía khách: `create`, `preparePayment`, `getPaymentStatus` |
| `order-items.service.ts` | Dựng dòng hàng từ giỏ: kiểm sản phẩm/SKU/tồn kho/giá, tính tạm tính |
| `order-shipping-quote.service.ts` | Tính lại phí ship phía server |
| `order-code.ts` + `order-code.service.ts` | Sinh mã đơn (hàm thuần, có spec) + retry khi trùng |
| `order-reconciliation.service.ts` | Đổi trạng thái thanh toán nguyên tử: `markPaid`, `flagForManualReview`, `expire…` (export cho `payments`) |
| `order-expiration.service.ts` | Job nền hết hạn đơn |
| `admin-orders.service.ts` / `.controller.ts` | Danh sách đơn cho admin |
| `payments`   | `POST /payments` (dựng QR SePay / COD), webhook SePay, chống xử lý trùng | `webhook_logs` |

Sơ đồ phụ thuộc hiện tại (mũi tên = "import module / gọi service"):

```
payments ──► orders ──► products ──► categories ──► common/cloudinary
                │            └──────────────────────► common/cloudinary
                └──► shipping ──► locations
mọi module có route bảo vệ ──► users (AdminGuard cần UsersService)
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
- **Auth**: route cần đăng nhập dùng `@UseGuards(JwtAuthGuard)`; route admin dùng `@UseGuards(JwtAuthGuard, AdminGuard)`. Lấy user hiện tại qua `@CurrentUser()` (tạo trong `common/auth` nếu chưa có), không đọc `req.user` rải rác.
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

Feature hiện có: `admin`, `auth`, `categories`, `home`, `locations`, `payments`, `products`, `shipping`, `users`.

`features/admin/` tổ chức như sau:

```
admin/
├── api.ts                 # mọi API admin
├── admin-shell.tsx        # khung trang admin (chỉ ghép các phần trong shell/)
├── shell/                 # admin-navigation.ts (cấu hình menu), sidebar, mobile nav, topbar, hooks/useAdminGuard, useSubmenus
├── components/            # UI KIT ADMIN dùng chung: AdminPageHeader, AdminAlert, MetaBox, Pagination,
│                          #   TableStateRow, SlideOver, form-styles.ts — màn mới phải dùng lại, không tự vẽ lại
└── <màn>/                 # products, categories, orders, accounts, dashboard
    ├── admin-<màn>.tsx    # component gốc: chỉ gọi hook + ghép components
    ├── hooks/             # useAdminXxx (tải dữ liệu, thao tác), useXxxForm…
    ├── components/        # bảng, toolbar, form, drawer…
    └── *.ts               # logic thuần: types, *-model.ts (map dữ liệu ↔ form), *-validation.ts, *-utils.ts, *-labels.ts
```

Mẫu tham khảo đúng kiến trúc:
- `features/payments/` — `checkout-page.tsx` chỉ ghép `hooks/` (`useCheckoutData`, `useAddressForm`, `useShippingQuote`, `useOrderSubmission`) với `components/`.
- `features/admin/products/` — form phức tạp: `useProductForm` + `product-form-model.ts` / `product-form-validation.ts` (thuần) + mỗi khối UI một component (`variant-item`, `variant-options-editor`, `variant-image-gallery`…). Biến thể sửa theo kiểu `variant` + `onChange(variant)`, phép biến đổi nằm trong `variant-utils.ts`.
- `features/admin/orders/` — danh sách có lọc/tìm/phân trang: `useAdminOrders` + `OrderFilters` / `OrdersTable` / `OrderDetailDrawer`.

UI dùng chung toàn site (trang khách) ở `components/`: `site-header`, `site-footer`, `feedback` (`ErrorMessage`, `LoadingMessage`), `empty-state`, `page-heading`.
Trang ghép nhiều feature (trang chủ = `home` + `products`) thì ghép ở `app/page.tsx`, không để feature này import component của feature kia.

### 3.2 Quy ước code frontend

- **`app/`**: `page.tsx` chỉ render component feature. Metadata/layout được phép ở đây; logic thì không.
- **Gọi API**: luôn qua `features/<x>/api.ts` → `lib/api.ts`. Không viết `fetch(...)` trong component hay hook; không tự tính lại `API_URL`.
- **Token / user đăng nhập**: chỉ qua `lib/auth-storage.ts`. Không gọi `localStorage.getItem("collectly-token")` trực tiếp ở nơi khác. Đổi trạng thái đăng nhập thì phát sự kiện `collectly-auth-change`.
- **State & side effect**: đặt trong custom hook (`hooks/useXxx.ts`). Component chỉ nhận dữ liệu và callback rồi hiển thị.
  Một component có > ~8 `useState` là dấu hiệu phải tách hook.
- **`"use client"`**: chỉ thêm vào component thật sự cần state/effect/browser API.
- **Type**: khai báo trong `types.ts` của feature. Type dùng nhiều feature → để ở feature sở hữu dữ liệu, feature khác `import type` từ đó.
- **Thông báo lỗi/loading**: dùng `ErrorMessage`, `LoadingMessage` trong `components/feedback.tsx`. Text hiển thị bằng tiếng Việt.
- **Styling**:
  - Trang khách hàng: class ngữ nghĩa trong `app/globals.css` (`page-shell`, `button button-primary`, `feedback`…).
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

- `features/A` **không import** từ `features/B`, ngoại trừ `import type` và `api.ts` của feature sở hữu dữ liệu (ví dụ `admin` dùng type từ `products`).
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
| Tồn kho (`orders` → `products`) | Chỉ kiểm `stock` khi tạo đơn, **không bao giờ trừ/hoàn** | Thêm `ProductsService.decreaseStock/restoreStock` nguyên tử; gọi từ `OrderReconciliationService.markPaid` (hoặc khi tạo đơn) và khi hết hạn/huỷ |
| Rate limit, job hết hạn đơn | Lưu trong bộ nhớ (`Map`, `setInterval`) | Chấp nhận khi chạy 1 instance; khi scale chuyển sang `@nestjs/throttler` + Redis, job có khoá |
| `shipping/shipping.service.ts` (~320 dòng) | Hơi vượt ngưỡng 300 dòng | Tách phần chuẩn hoá địa chỉ / map dịch vụ ra file thuần |
| Trang khách `features/auth/**`, `products/product-detail` (variant picker, quantity), `payments/**` | Dùng Tailwind thay vì class trong `globals.css` (lệch quy ước style) | Khi đổi giao diện các trang này, chuyển sang class ngữ nghĩa trong `globals.css` |
| Backend `common/` | Chưa có validate env lúc khởi động, global exception filter, health check | Thêm `common/config` (validationSchema), `common/filters`, `GET /api/health` |
