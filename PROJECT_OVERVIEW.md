# Collectly Store

Website thương mại điện tử bán thiết bị công nghệ, xây dựng trong học phần **Cơ sở dữ liệu phi quan hệ (NoSQL)**. Project gồm giao diện khách hàng bằng Next.js, REST API bằng NestJS và cơ sở dữ liệu MongoDB.

Hệ thống hiện hỗ trợ xem sản phẩm, danh mục, đăng ký, đăng nhập và cập nhật hồ sơ. Backend có API quản trị sản phẩm/danh mục. Giỏ hàng và đơn hàng mới có thiết kế collection, chưa có chức năng sử dụng trên ứng dụng.

**Phạm vi báo cáo:** tổng hợp các đợt triển khai danh mục, sửa dependency injection, kiểm chứng HTTP/UI và xử lý cổng bị chiếm. Cập nhật mới nhất ngày **06/12/2026** bổ sung upload ảnh danh mục Cloudinary và điều hướng admin. Kết quả các đợt cũ được giữ bên dưới và có ghi ngày; các chức năng khác không mặc định là đã kiểm thử thành công.

| Hạng mục                       | Trạng thái bàn giao                                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Backend danh mục và phân quyền | Upload thật 200, tạo bằng URL vừa upload 201; thiếu token 401, customer 403, file sai/thiếu/quá 5 MB 400              |
| Lỗi DI khi khởi động           | Đã sửa wiring, khởi động thành công trong đợt kiểm tra                                                                |
| Giao diện danh mục             | Menu, preview, tạo/sửa, ảnh ở danh sách admin và `/categories` đạt bằng Edge thật; menu kiểm tra desktop và 390 × 844 |
| Build / unit test              | Backend build qua; 3 suite danh mục / 34 test qua; frontend build bị chặn bởi component đơn hàng bị thiếu             |
| Lint frontend                  | 6 file sửa/tạo trong đợt mới qua; không chạy lint toàn frontend trong đợt này                                         |
| Dữ liệu kiểm thử               | Đã xóa 2 tài khoản, 3 danh mục và 3 ảnh Cloudinary tạm của đợt mới; kiểm tra không còn bản ghi tạm                    |
| Server kiểm thử do agent mở    | Đã dừng backend và frontend sau khi xử lý xung đột cổng; không khẳng định trạng thái các server người dùng tự mở      |

**Quy ước cập nhật báo cáo:** sau mỗi nhiệm vụ trong project, cập nhật file này với phần đã làm, file thay đổi, kết quả kiểm tra thực tế và việc còn tồn tại trước khi kết thúc.

## Tách component / use case để dễ bảo trì (07/12/2026, đợt 2)

- **Đã làm (frontend):**
  - UI kit admin dùng chung `features/admin/components/`: `AdminPageHeader`, `AdminAlert` (có nút đóng), `MetaBox`, `Pagination`, `TableStateRow`, `SlideOver`, `form-styles.ts`.
  - `admin/orders` (360 dòng) → `hooks/useAdminOrders` + `OrderFilters`, `OrdersTable`, `OrderDetailDrawer`, `PaymentBadge`, `order-labels.ts`.
  - `admin/accounts` (321 dòng) → `useAdminAccounts`, `useAccountSelection`, `AccountsToolbar`, `BulkActionsBar`, `AccountsTable`, `AccountRoleCell`; form tạo tài khoản sang `account-create-form.tsx`.
  - `admin/products`:
    - `variant-accordion` (589 dòng) → `VariantItem`, `VariantItemHeader`, `VariantPricingFields`, `VariantColorFields`, `VariantOptionsEditor`, `VariantImageGallery` + `variant-utils.ts`.
    - `product-form` (479 dòng) → `useProductForm`, `useSlugEditor`, `ProductBasicInfo`, `SlugEditor`, `PublishBox`, `ProductPreviewCard`.
    - `admin-products` → `useAdminProducts`.
    - Logic thuần: `product-form-model.ts` (Product ↔ form, payload), `product-form-validation.ts`, `standard-options.ts`, `category-groups.ts` (bỏ logic gom danh mục bị lặp ở 2 nơi).
    - `product-list-table` → `ProductListToolbar`, `ProductRow`.
  - `admin-shell` (287 dòng) → `shell/admin-navigation.ts` (menu dạng cấu hình), `AdminSidebar`, `AdminMobileNav`, `AdminTopbar`, `useAdminGuard`, `useSubmenus`.
  - `admin/categories` → `useAdminCategories`, `useCategoryForm`, `useCategoryImage`, `CategoryList`, `CategoryImageFields`.
  - `auth-form` (385 dòng) → `LoginForm`, `RegisterForm`, `AuthLayout`, `GoogleSignupButton`, `useLoginForm`, `useRegisterForm`, `useSaveSession`.
  - `forgot-password` → `useForgotPassword`, `useCountdown`, `OtpInput`, `otp.ts` (hàm thuần).
  - Storefront:
    - `ProductCard`, `VariantPicker`, `QuantityStepper`, `useProducts`, `useProductDetail`, `useCategories`.
    - `components/empty-state.tsx`, `components/page-heading.tsx`.
    - Trang chủ tách `features/home` (`HomeHero`, `FeaturedSection`, `Manifesto`).
    - `app/page.tsx`, `app/products/page.tsx`, `app/categories/page.tsx` chỉ còn render component.
  - `lib/format.ts` thêm `formatDateTime`; bỏ `formatVND`/`formatMoney` trùng lặp, dùng `money`. Prettier toàn `frontend/src`.
- **Đã làm (backend):**
  - `orders.service.ts` (396 → 209 dòng) tách theo use case:
    - `order-items.service.ts`: kiểm kho, tính tiền.
    - `order-code.ts` + `order-code.service.ts`: sinh mã, retry khi trùng; có spec.
    - `order-reconciliation.service.ts`: `markPaid`, `flagForManualReview`, `expireIfOverdue`, `expirePendingBankOrders`.
  - Webhook SePay và job hết hạn đơn gọi `OrderReconciliationService`.
  - `isDuplicateKey` chuyển sang `common/mongo/mongo-errors.ts`.
- **Thay đổi hành vi nhỏ (có chủ đích):**
  - Thông báo admin thống nhất cỡ chữ 13px, có bóng nhẹ.
  - Menu mobile admin dùng cùng cấu hình và thứ tự với sidebar. Bỏ link "Danh mục" lặp, vì đã có trong nhóm Sản phẩm.
  - Sau khi bấm "Gửi lại mã" OTP, ô OTP được dựng lại và focus ô đầu.
  - Form sản phẩm thu hồi URL blob của bản form mới nhất khi rời trang (trước đây chỉ của bản đầu tiên).
  - API route, payload và nghiệp vụ không đổi.
- **Kiểm tra thực tế:**
  - Frontend: `npx tsc --noEmit` sạch, `npm run lint` sạch, `npm run build` thành công 22 route.
  - Backend: `npx tsc --noEmit` sạch, ESLint sạch, `npx jest` 9 suite / 68 test qua (thêm `order-code.spec.ts`), `npm run build` qua.
  - Chạy `node dist/main.js` trên cổng phụ (cổng 4000 đang có tiến trình khác của người dùng, không động tới). DI khởi tạo đủ module.
    - `GET /api/products` 200.
    - `GET /api/payments/:code/status` trả `not_found` đúng.
    - `/api/admin/orders` 401 khi thiếu token.
    - `POST /api/sepay-webhook` 401 khi sai chữ ký.
- **Việc còn tồn tại:**
  - Chưa kiểm thử bằng trình duyệt các màn admin, auth và checkout sau khi tách.
  - Tồn kho vẫn chưa trừ/hoàn.
  - `shipping.service.ts` khoảng 320 dòng.
  - Một số trang khách dùng Tailwind thay vì class `globals.css`.
  - Chi tiết xem mục 5 `docs/ARCHITECTURE.md`.

## Refactor theo kiến trúc Modular Monolith + Feature-based (07/12/2026)

- **Đã làm:**
  - Viết chuẩn kiến trúc `docs/ARCHITECTURE.md`, luật cho AI/người đóng góp `AGENTS.md`, `CLAUDE.md`.
  - Backend: tách module `orders` (collection `orders`: tạo đơn, cấp mã thanh toán, trạng thái, job hết hạn, đối soát, `GET /api/admin/orders`) khỏi `payments` (QR SePay, webhook, `webhook_logs`). `payments` gọi `OrdersService`; `orders` gọi `ProductsService.findActiveByIds`; `products` gọi `CategoriesService.findByIdOrNull` — không module nào còn inject Model của module khác.
  - Backend `common/`: `CloudinaryService` dùng chung (bỏ code upload bị copy ở products/categories), `@CurrentUser()`, `FixedWindowRateLimiter`. Auth/SMTP/Mongo URI đọc qua `ConfigService`. Hàm thuần SePay tách ra `payments/sepay-payload.ts` kèm test.
  - Frontend: `lib/auth-storage.ts` (thay mọi `localStorage` trực tiếp), `lib/api.ts` hỗ trợ `FormData` + `uploadFile` (bỏ 2 hàm upload tự `fetch`), `lib/format.ts` (formatter VND dùng chung). `checkout-page.tsx` 923 dòng tách thành 4 hook + 5 component. Màn admin chuyển vào thư mục con (`admin/orders/`, `admin/accounts/`, `admin/dashboard/`, `admin/products/`, `admin/categories/`). Sửa 7 lỗi ESLint có sẵn, format `profile.tsx`, `admin-orders.tsx`; thêm `frontend/.prettierrc`.
  - Không đổi API route, payload hay hành vi nghiệp vụ.
- **Kiểm tra thực tế:** backend `npx tsc --noEmit` sạch (trước có 2 lỗi trong spec), ESLint sạch, `npx jest` 8 suite / 64 test qua (thêm 11 test), `npm run build` qua; chạy `node dist/main` với MongoDB local: DI khởi tạo đủ module, `GET /api/categories`, `GET /api/products` (populate danh mục) trả dữ liệu, `GET /api/payments/:code/status` 200, `/api/admin/orders`, `/api/users/me`, `POST /api/payments` 401 khi thiếu token, `POST /api/sepay-webhook` 401 khi sai chữ ký. Frontend `npx tsc --noEmit` sạch, ESLint sạch (trước 7 lỗi), `npm run build` thành công 22 route.
- **Việc còn tồn tại:** chưa kiểm thử trên trình duyệt luồng checkout/admin sau refactor; tồn kho vẫn chưa được trừ/hoàn; các component lớn đã được tách ở đợt 2 ở trên — xem mục 5 của `docs/ARCHITECTURE.md`. Prettier backend đã format lại toàn bộ `backend/src` (chỉ khoảng trắng/xuống dòng).

### Cập nhật API tra cứu Tỉnh/TP, Phường/Xã, Cước vận chuyển và Luồng Checkout (ViettelPost + SePay/COD)

- **Đã làm:**
  - Tạo module `LocationsModule` (`backend/src/locations/`) với `ViettelPostClient` dùng chung và các endpoint công khai `GET /api/locations/provinces`, `GET /api/locations/wards?provinceId=<id>` và `GET /api/locations/provinces/:provinceId/wards` (hỗ trợ `search`, `refresh=true`/`1`), cache TTL và gộp request đồng thời.
  - Tạo module `ShippingModule` (`backend/src/shipping/`) cung cấp `POST /api/shipping/prices` (`getPriceAllNlp`) và `POST /api/shipping/price` (`getPrice` theo ID) kèm header `Token`, `Content-Type: application/json;charset=UTF-8` và `Cookie`.
  - Mở rộng `PaymentsModule` (`POST /api/payments`, `Order` schema) tích hợp `ShippingService`: server tự tính lại cước vận chuyển ViettelPost; nếu `paymentMethod: 'bank'` (online) truyền `MONEY_COLLECTION = 0` và cộng `shippingFee` vào `totalPrice` + QR SePay; nếu `paymentMethod: 'cod'` truyền `MONEY_COLLECTION = subtotal`, lưu tách `subtotal`, `shippingFee`, `codAmount = subtotal` và không tạo QR SePay.
  - Mở khóa đặt hàng trên trang chi tiết sản phẩm (`product-detail.tsx`) để chuyển sang trang `/checkout` (`frontend/src/app/checkout/page.tsx`, `frontend/src/features/payments/checkout-page.tsx`) chọn Tỉnh/TP → Phường/Xã, gói dịch vụ ViettelPost, phương thức thanh toán Online/COD và hiển thị QR SePay + polling trạng thái.
- **File thay đổi / tạo:** `backend/src/locations/*`, `backend/src/shipping/*`, `backend/src/payments/schemas/order.schema.ts`, `backend/src/payments/dto/create-payment.dto.ts`, `backend/src/payments/payments.module.ts`, `backend/src/payments/payments.service.ts`, `backend/src/payments/payments.service.spec.ts`, `backend/src/app.module.ts`, `backend/.env.example`, `frontend/src/features/locations/api.ts`, `frontend/src/features/shipping/api.ts`, `frontend/src/features/payments/api.ts`, `frontend/src/features/payments/checkout-page.tsx`, `frontend/src/features/products/types.ts`, `frontend/src/features/products/product-detail.tsx`, `frontend/src/features/users/types.ts`, `frontend/src/app/checkout/page.tsx`, `PROJECT_OVERVIEW.md` (và bổ sung các biến `VIETTELPOST_*` / `PROVINCES_CACHE_TTL_MS` vào `backend/.env`).
- **Kiểm tra thực tế:** Backend ESLint các file liên quan không báo lỗi; backend `npm test -- --runInBand` đạt 6 suite / 43 test (mock `fetch` và model); backend `npm run build` thành công. Frontend `npx --no-install tsc --noEmit` và ESLint các thư mục liên quan không báo lỗi; frontend `npm run build` bị lỗi `EPERM` khi `unlink` trong `.next\build\chunks`.
- **Việc còn tồn tại:** Chưa điền `VIETTELPOST_TOKEN` thật và chưa chạy kiểm chứng mạng/E2E giữa frontend–backend–ViettelPost–MongoDB; cần chạy lại `npm run build` trong `frontend/` ngoài môi trường bị khóa file `.next` nếu dùng bản build production.

## Admin danh mục — upload Cloudinary và menu Sản phẩm (06/12/2026)

### Phần đã làm

- Thêm `POST /api/categories/upload`, HTTP thành công **200**, trả `{ url, publicId }`; dùng `JwtAuthGuard`, `AdminGuard`, `FileInterceptor('file')`. Luồng service theo mẫu products: đọc cấu hình qua `ConfigService`/biến môi trường, kiểm tra JPEG/PNG/WebP tối đa 5 MB, dùng `upload_stream` từ buffer; thư mục `collectly-store/categories`.
- Giữ 5 endpoint CRUD và validation `image` URL Cloudinary hoặc rỗng. Không sửa module products, auth, users, payments; không thêm thư viện.
- Thêm 3 tên biến Cloudinary với giá trị trống vào `backend/.env.example`. Không mở, sửa hoặc in nội dung `backend/.env`; ứng dụng tự nạp cấu hình khi khởi động như luồng hiện có.
- Tách `CategoryForm` dùng chung khi tạo/sửa: chọn file, xem trước bằng blob URL, giữ ô URL nhập tay, upload trước khi ghi danh mục. Upload lỗi hiển thị thông báo và không gọi API lưu. Sau upload thành công, giữ URL để thử lưu lại mà không upload trùng nếu ghi danh mục thất bại; thu hồi blob URL khi đổi ảnh/rời form.
- `/admin/categories` là danh sách có ảnh, sửa và xóa; `/admin/categories/new` là form thêm mới. Bố cục hộp nội dung và sidebar theo style WordPress của trang sản phẩm.
- Desktop/mobile bỏ link Danh mục độc lập. Submenu Sản phẩm có Tất cả sản phẩm, Thêm sản phẩm, Tất cả danh mục, Thêm danh mục; tự mở khi đi vào các route danh mục.

### File thay đổi

| Trạng thái | File                                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| Sửa        | `backend/src/categories/categories.controller.ts`, `categories.service.ts`, `categories.service.spec.ts` |
| Tạo        | `backend/src/categories/categories.upload.spec.ts`                                                       |
| Sửa        | `backend/.env.example`                                                                                   |
| Sửa        | `frontend/src/features/admin/api.ts`, `admin-categories.tsx`, `admin-shell.tsx`                          |
| Tạo        | `frontend/src/features/admin/categories/category-form.tsx`                                               |
| Sửa        | `frontend/src/app/admin/(protected)/categories/page.tsx`                                                 |
| Tạo        | `frontend/src/app/admin/(protected)/categories/new/page.tsx`                                             |
| Cập nhật   | `PROJECT_OVERVIEW.md`                                                                                    |

### Kết quả kiểm tra thực tế

| Kiểm tra                                                | Kết quả                                                                                                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend `npm run build`                                 | **Đạt**                                                                                                                                                                                     |
| Backend `npm test -- --runInBand categories`            | **Đạt: 3 suite, 34 test**; gồm CRUD cũ, validation URL và upload (thiếu/sai file, giới hạn 5 MB, thiếu cấu hình, stream buffer, kết quả/lỗi Cloudinary)                                     |
| `POST /api/categories/upload` bằng admin, file PNG thật | **200**, có `publicId`, URL khớp `https://res.cloudinary.com/<cloud>/image/upload/...`                                                                                                      |
| `POST /api/categories` bằng URL vừa upload              | **201**, ảnh lưu đúng URL                                                                                                                                                                   |
| Upload không token / token customer                     | **401 / 403**                                                                                                                                                                               |
| Upload file `text/plain` / thiếu file / lớn hơn 5 MB    | **400 / 400 / 400**, thông báo rõ                                                                                                                                                           |
| Edge thật, đăng nhập admin                              | **Đạt** qua form đăng nhập; không giả lập API hoặc guard                                                                                                                                    |
| Menu desktop 1440 × 1000 và mobile 390 × 844            | **Đạt**, có đủ 4 link dưới Sản phẩm, không còn Danh mục độc lập; trang không tràn ngang                                                                                                     |
| Chọn file → preview → lưu → danh sách admin             | **Đạt**, ảnh blob tải được, upload **200**, tạo **201**, ảnh Cloudinary tải được và đúng URL đã lưu                                                                                         |
| Form với file không phải ảnh                            | **Đạt**, upload **400**, có thông báo và không gửi POST tạo danh mục                                                                                                                        |
| Chỉnh sửa từ danh sách bằng form chung                  | **Đạt**, tên được cập nhật, giữ ảnh hiện có                                                                                                                                                 |
| `/categories` phía client                               | **Đạt**, hiện danh mục vừa tạo/sửa; ảnh tải được và khớp URL trong API                                                                                                                      |
| Lint 6 file frontend sửa/tạo                            | **Đạt** qua `npm run lint --` với danh sách file cụ thể                                                                                                                                     |
| Frontend `npm run build`                                | **Không đạt**: route `src/app/admin/(protected)/orders/page.tsx` có sẵn import `@/features/admin/admin-orders`, nhưng component không tồn tại                                               |
| Frontend `npx --no-install tsc --noEmit`                | **Không đạt**: cùng lỗi component đơn hàng và `src/features/payments/api.ts` import `paymentApi`/`publicPaymentApi` không được export từ `@/lib/api`; không có lỗi báo tại các file sửa/tạo |
| Dọn dữ liệu                                             | **Đạt**: tổng 3 danh mục được xóa qua API (200); 2 tài khoản tạm được xóa, kiểm tra còn 0 tài khoản/danh mục tạm; 3 ảnh Cloudinary xóa trả `ok`                                             |

Lần upload đầu trong sandbox trả 400 với `Unknown error`; khi chạy backend kiểm thử ngoài sandbox, upload thật thành công. Tải CDN trực tiếp trong sandbox báo `EACCES`, ngoài sandbox trả 200 với `image/png`. Kiểm chứng UI thành công dùng Edge ẩn với hồ sơ riêng, tắt extension/proxy; dùng frontend dev vì production build bị chặn bởi lỗi nêu trên. Không gặp lỗi thiếu cấu hình Cloudinary và không suy đoán giá trị cấu hình từ `.env`.

### Việc còn tồn tại

- Frontend production build chưa đạt do component đơn hàng bị thiếu. Người dùng đã chọn **giữ phạm vi danh mục và báo lỗi build**, không bổ sung component thông báo thay thế.
- Type-check toàn frontend còn lỗi đơn hàng và payments đã nêu; giữ nguyên theo giới hạn nhiệm vụ. Các kết quả build frontend thành công trong mục lịch sử bên dưới thuộc phiên bản kiểm tra trước đây.
- Luồng upload danh mục HTTP/UI đã kiểm chứng; cần xử lý các lỗi ngoài phạm vi trước khi kiểm chứng lại trên bản frontend production.

Đã dừng các server và trình duyệt do agent mở, dọn file chứa phiên kiểm thử/hồ sơ trình duyệt tạm. Không commit, push hoặc đổi nhánh.

## Mục lục

- [Trạng thái triển khai danh mục sản phẩm](#trạng-thái-triển-khai-danh-mục-sản-phẩm)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Chức năng hiện có](#chức-năng-hiện-có)
- [Cấu trúc project](#cấu-trúc-project)
- [Các trang giao diện](#các-trang-giao-diện)
- [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
- [Cài đặt và chạy](#cài-đặt-và-chạy)
- [Danh sách API](#danh-sách-api)
- [Tạo admin và dữ liệu ban đầu](#tạo-admin-và-dữ-liệu-ban-đầu)
- [Các lệnh phát triển và kiểm thử](#các-lệnh-phát-triển-và-kiểm-thử)
- [Phạm vi chưa hoàn thiện](#phạm-vi-chưa-hoàn-thiện)
- [Lỗi thường gặp](#lỗi-thường-gặp)

## Trạng thái triển khai danh mục sản phẩm

Cập nhật ngày **23/11/2026** — **lịch sử kiểm chứng**, không thay thế kết quả mới ngày 06/12/2026 ở trên. Phần này ghi kết quả của đợt làm chức năng danh mục; trạng thái triển khai mã nguồn và kết quả kiểm chứng thực tế được ghi riêng.

### Đã triển khai

- Giữ nguyên 5 endpoint có sẵn: `GET /api/categories`, `GET /api/categories/:id`, `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id`.
- Giữ nguyên sắp xếp `order` tăng dần rồi `name`, xử lý bản ghi không tồn tại và hai guard JWT/admin cho thao tác ghi.
- Bổ sung chuyển lỗi trùng slug của MongoDB thành `409 Conflict` cho cả tạo và sửa danh mục.
- Bổ sung validation `image`: URL HTTPS dạng `https://res.cloudinary.com/<cloud>/image/upload/...` hoặc chuỗi rỗng; không lưu file/base64 và không thêm SDK upload.
- Trang `/categories` lấy dữ liệu thật từ API, giữ thứ tự API; hàng ngang cuộn được đã được kiểm chứng trên desktop và 390 × 844.
- Liên kết từng danh mục đến `/products?category=<id>`; có trạng thái tải, lỗi và danh sách trống.
- Ảnh rỗng hoặc tải lỗi hiện khối dự phòng có nền, kích thước bằng ô ảnh thật và chữ cái đầu căn giữa; đã kiểm chứng cả hai trường hợp bằng trình duyệt.
- Thêm unit test cho lỗi ghi dữ liệu và validation ảnh. Không thêm dependency mới.

### File đã sửa / tạo trong đợt này

| Trạng thái                                        | File                                                                         |
| ------------------------------------------------- | ---------------------------------------------------------------------------- |
| Sửa                                               | `backend/src/categories/categories.service.ts`                               |
| Sửa                                               | `backend/src/categories/dto/create-category.dto.ts`                          |
| Sửa                                               | `backend/src/categories/dto/update-category.dto.ts`                          |
| Sửa                                               | `backend/src/categories/schemas/category.schema.ts`                          |
| Tạo                                               | `backend/src/categories/category-image.ts`                                   |
| Tạo                                               | `backend/src/categories/categories.service.spec.ts`                          |
| Tạo                                               | `backend/src/categories/dto/category-image.spec.ts`                          |
| Sửa wiring                                        | `backend/src/products/products.module.ts` — thêm `UsersModule` vào `imports` |
| Sửa                                               | `frontend/src/features/categories/category-list.tsx`                         |
| Tạo, sau đó đổi tên từ `category-list.module.css` | `frontend/src/features/categories/category-list.css`                         |
| Tạo / cập nhật                                    | `PROJECT_OVERVIEW.md` — báo cáo tổng hợp và hướng dẫn chạy                   |

### Sửa lỗi khởi động backend

`AdminGuard` phụ thuộc `UsersService`, được `UsersModule` cung cấp và export. `CategoriesModule` đã import `UsersModule` đúng cách. Trong `ProductsModule`, câu lệnh import TypeScript đã có nhưng mảng `@Module.imports` thiếu module này, gây `UnknownDependenciesException` khi khởi động.

Đã sửa duy nhất `backend/src/products/products.module.ts`, **dòng 13**: thêm `UsersModule,` vào mảng `imports`. Không thay đổi logic guard, controller, service, DTO hoặc schema trong đợt sửa DI. Backend sau đó khởi động thành công bằng `npm run start:prod`.

MongoDB tại `localhost:27017` kết nối được. Đã kiểm tra các khóa `MONGODB_URI`, `JWT_SECRET`, `OTP_HASH_SECRET` có giá trị trong `backend/.env`; không sửa file và không ghi giá trị bí mật vào báo cáo.

**Xử lý cổng bị chiếm khi người dùng chạy lại:** log `EADDRINUSE ... :::4000` xuất hiện do phiên backend kiểm thử trước đó vẫn chạy (PID 4536). Trước khi dừng, `/api` trả 200 với `Hello World!` và `/api/categories` trả 200. Đã dừng đúng phiên kiểm thử và kiểm tra cổng 4000 không còn phản hồi HTTP; người dùng có thể chạy lại `npm run start:prod` trong `backend/`. Không cần sửa mã nguồn hoặc đổi `.env` cho lỗi này.

**Frontend báo `EADDRINUSE ... :::3000`:** phiên `next start` dùng kiểm thử vẫn chạy nên người dùng không mở thêm được server cùng cổng. Đã dừng đúng phiên frontend kiểm thử và xác nhận `localhost:3000/categories` không còn phản hồi HTTP. Người dùng có thể chạy lại `npm start` trong `frontend/`; không cần build lại chỉ để giải phóng cổng. Sau các lần kiểm thử tiếp theo, dừng các server do agent tự mở trước khi bàn giao, trừ khi người dùng yêu cầu giữ chạy.

### Kết quả kiểm tra thực tế

| Kiểm tra                                                                      | Kết quả                                                                                                                                                                                  |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend `npm run build`                                                       | Thành công                                                                                                                                                                               |
| Backend `npm test -- --runInBand`                                             | Thành công: 3 test suite, 25 test                                                                                                                                                        |
| Backend `npm run start:prod`                                                  | Thành công sau khi bổ sung wiring `UsersModule`                                                                                                                                          |
| `GET http://localhost:4000/api`                                               | HTTP **200**, body `Hello World!`                                                                                                                                                        |
| Frontend `npm run build`                                                      | Thành công, có route `/categories`                                                                                                                                                       |
| Frontend `npm run lint`                                                       | Thất bại: 4 lỗi `react-hooks/set-state-in-effect` trong `admin-accounts.tsx`, `admin-categories.tsx`, `admin-products.tsx`, `admin-shell.tsx`; các file này thuộc phạm vi không được sửa |
| Frontend `npx --no-install eslint src/features/categories src/app/categories` | Thành công                                                                                                                                                                               |
| `GET http://localhost:3000/categories`                                        | HTTP **200**; đây là trang frontend, không phải API danh mục                                                                                                                             |
| `GET http://localhost:4000/api/categories`                                    | HTTP **200**, đọc được dữ liệu từ MongoDB                                                                                                                                                |

Frontend build, lint toàn project và lint riêng danh mục đã được chạy lại trong đợt sửa CSS: build và lint danh mục thành công; lint toàn project vẫn có 4 lỗi admin nêu trên. Backend build/test đã chạy lại thành công trong đợt sửa DI, không chạy lại trong đợt chỉ sửa CSS.

### Kiểm chứng HTTP danh mục bằng dữ liệu thật

Đã đăng ký hai tài khoản kiểm thử qua API, dùng mongosh cấp một tài khoản thành `admin`, rồi đăng nhập lại để nhận token mới. Bảng dưới là mã HTTP thực tế, không suy ra từ unit test.

| Thao tác                     | Điều kiện                                                            | HTTP / kết quả thực tế              |
| ---------------------------- | -------------------------------------------------------------------- | ----------------------------------- |
| `GET /api/categories`        | Không token                                                          | **200**                             |
| `POST /api/categories`       | Không token                                                          | **401**                             |
| `POST /api/categories`       | Token customer                                                       | **403**                             |
| `POST /api/categories`       | Admin, ảnh `https://res.cloudinary.com/demo/image/upload/sample.jpg` | **201**                             |
| `POST /api/categories`       | Admin, `image: ""`                                                   | **201**                             |
| `POST /api/categories`       | Admin, slug trùng                                                    | **409**                             |
| `PATCH /api/categories/:id`  | Admin sửa tên danh mục                                               | **200**                             |
| `DELETE /api/categories/:id` | Admin                                                                | **200**, body `{ "deleted": true }` |
| `GET /api/categories/:id`    | ID vừa xóa                                                           | **404**                             |

### Sửa CSS và kiểm chứng UI mới nhất

**Nguyên nhân đã xác định:** `category-list.tsx` import `category-list.module.css` đúng cú pháp; 7 tên class dùng trong component đều khớp stylesheet. Tuy nhiên, quy tắc Turbopack hiện tại xử lý mọi `*.css` với `as: "*.css"`, làm stylesheet được phát ra như CSS thường và export thành `{}`. Vì vậy `styles.list`, `styles.visual` và các class khác không có giá trị; trình duyệt nhận `className` rỗng. CSS vẫn tải nhưng không khớp phần tử, không phải lỗi bị CSS khác ghi đè.

**Cách sửa trong phạm vi danh mục:** đổi `category-list.module.css` thành `category-list.css`, import dưới dạng side effect và gán class riêng có tiền tố `collectly-category-` trong `category-list.tsx`. Giữ bố cục đã viết, điều chỉnh khối dự phòng chiếm toàn bộ ô ảnh. Không thay đổi `next.config.ts`, CSS chung, API, link, backend, `.env` hoặc các feature khác.

Đã mở bản build mới tại `http://localhost:3000/categories` trong Chrome ở desktop **1440 × 1000** và **390 × 844**, dùng **8 danh mục tạm tạo qua API thật**: có ảnh Cloudinary hợp lệ, ảnh rỗng và URL Cloudinary không tồn tại để kiểm tra lỗi tải. Backend `/api/categories` trả **200**.

| Tiêu chí                                           | Desktop                                                           | 390 × 844                                                        |
| -------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| Ảnh Cloudinary tải thành công                      | Đạt                                                               | Đạt                                                              |
| Ảnh ở trên tên                                     | Đạt                                                               | Đạt                                                              |
| Thứ tự danh mục khớp API                           | Đạt                                                               | Đạt                                                              |
| Bấm danh mục chuyển đúng `/products?category=<id>` | Đạt                                                               | Đạt                                                              |
| Hàng ngang cuộn được                               | Đạt: `scrollWidth` 1456 > `clientWidth` 1120, cuộn thực tế 188 px | Đạt: `scrollWidth` 1080 > `clientWidth` 333, cuộn thực tế 140 px |
| Kích thước mục cố định, không co giãn              | Đạt: rộng 160 px                                                  | Đạt: rộng 120 px                                                 |
| Ảnh rỗng hiện ô dự phòng đúng                      | Đạt: 160 × 160 px, có nền, chữ `D` căn giữa                       | Đạt: 120 × 120 px, có nền, chữ `D` căn giữa                      |
| URL ảnh tải lỗi hiện ô dự phòng đúng               | Đạt: 160 × 160 px, có nền, chữ `L` căn giữa                       | Đạt: 120 × 120 px, có nền, chữ `L` căn giữa                      |
| Trang không tràn ngang                             | Đạt                                                               | Đạt                                                              |

Đã kiểm tra DOM, computed style, kích thước, khả năng cuộn, thao tác chuyển trang và ảnh chụp màn hình thực tế. Cả hai kích thước đều dùng `display: flex`, `overflow-x: auto`; thứ tự khớp API và các ô dự phòng bằng kích thước ô ảnh thật. Không còn tiêu chí UI nào của nhiệm vụ sửa CSS chưa được kiểm chứng.

Đã xóa dữ liệu tạm sau mỗi đợt: đợt HTTP/DI xóa 10 danh mục còn lại và 2 tài khoản (danh mục thử DELETE đã xóa qua API); đợt CSS xóa 8 danh mục và 1 tài khoản kiểm thử. Không cài thêm thư viện, commit, push hay đổi nhánh. Việc còn tồn tại: 4 lỗi lint trong feature admin ngoài phạm vi sửa danh mục.

## Công nghệ sử dụng

Các phiên bản dưới đây lấy từ `package.json` của project.

| Thành phần                   | Công nghệ                                    | Vai trò                                                                                         |
| ---------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Frontend                     | Next.js `16.4.5`, React `19.3.0`, TypeScript | Giao diện bằng App Router                                                                       |
| Giao diện                    | Tailwind CSS 4, CSS tùy chỉnh                | Bố cục, màu sắc, responsive                                                                     |
| Backend                      | NestJS 11, TypeScript                        | REST API tổ chức theo module                                                                    |
| Dữ liệu                      | MongoDB, Mongoose `^9.12.0`                  | Schema, lưu trữ và truy vấn document                                                            |
| Cấu hình                     | `@nestjs/config`, file `.env`                | Nạp biến môi trường backend                                                                     |
| Validation                   | `class-validator`, `class-transformer`       | Kiểm tra DTO và dữ liệu lồng nhau                                                               |
| Xác thực                     | JWT HS256, `node:crypto`                     | Ký token; băm mật khẩu bằng scrypt với salt ngẫu nhiên                                          |
| Chất lượng mã                | ESLint, Prettier ở backend                   | Kiểm tra và định dạng mã nguồn                                                                  |
| Kiểm thử backend             | Jest, Supertest                              | Unit test và e2e test                                                                           |
| Dịch vụ có sẵn trong backend | Cloudinary, Multer, Nodemailer               | Upload ảnh sản phẩm và gửi email khôi phục mật khẩu; không được thêm trong các đợt sửa danh mục |

Frontend và backend có `package.json`, lockfile riêng; cần chạy các lệnh npm trong thư mục tương ứng.

## Chức năng hiện có

### Giao diện khách hàng

- **Trang chủ:** giới thiệu Collectly, hiển thị danh sách sản phẩm và liên kết điều hướng.
- **Sản phẩm:** xem danh sách, lọc theo danh mục, xem chi tiết theo ID.
- **Chi tiết:** tên, mô tả, danh mục, giá thấp nhất và các phiên bản gồm SKU, giá, tồn kho.
- **Danh mục:** xem danh sách và chuyển sang sản phẩm thuộc danh mục đã chọn.
- **Hiển thị danh mục:** đã xác nhận dữ liệu API thật, ảnh, liên kết, cuộn ngang và ô dự phòng cho ảnh rỗng/tải lỗi trên desktop và 390 × 844.
- **Tài khoản:** đăng ký, đăng nhập, đăng xuất; xem tên, email, vai trò; sửa tên và số điện thoại.
- **Quản trị:** đã có các trang dashboard, tài khoản, danh mục và sản phẩm; đây là chức năng có sẵn, không được sửa trong nhiệm vụ danh mục.
- **Khôi phục mật khẩu:** đã có giao diện và API OTP qua SMTP; chưa kiểm chứng gửi email thật trong các đợt kiểm tra danh mục.
- **Trạng thái:** thông báo đang tải, lỗi, dữ liệu trống và cập nhật hồ sơ thành công.
- **Responsive:** bố cục điều chỉnh cho màn hình nhỏ bằng CSS media query.

Ảnh minh họa sản phẩm hiện được dựng bằng CSS và chữ cái đầu tên sản phẩm. Giao diện chưa hiển thị ảnh thực từ dữ liệu.

### Backend và phân quyền

- CRUD sản phẩm và danh mục qua REST API.
- Danh sách sản phẩm mặc định lấy `isActive: true`, sắp xếp mới nhất trước; mã nguồn có lọc `categoryId`, tìm tên bằng `name`/`search` và tùy chọn `includeInactive=true`.
- Truy vấn sản phẩm dùng `populate` để trả thêm tên, slug danh mục.
- Danh mục được sắp xếp theo `order`, sau đó theo `name`.
- Đăng ký kiểm tra email trùng; email lưu dưới dạng chữ thường; mật khẩu được băm trước khi lưu.
- `passwordHash` mặc định bị loại khỏi kết quả truy vấn người dùng.
- JWT có thời hạn **24 giờ**. Frontend lưu token trong `localStorage`, gửi qua header `Authorization: Bearer <token>`.
- `JwtAuthGuard` bảo vệ API hồ sơ; kết hợp `AdminGuard` cho thao tác tạo, sửa, xóa sản phẩm/danh mục.
- `ValidationPipe` toàn cục kiểm tra DTO và loại bỏ trường không được khai báo trong DTO.
- CORS cho phép origin cấu hình qua `FRONTEND_URL`.

| Đối tượng      | Quyền hiện có                                           |
| -------------- | ------------------------------------------------------- |
| Chưa đăng nhập | Xem sản phẩm/danh mục, đăng ký, đăng nhập               |
| `customer`     | Quyền công khai; xem và cập nhật hồ sơ của mình         |
| `admin`        | Các quyền trên; tạo, sửa, xóa sản phẩm/danh mục qua API |

Tài khoản đăng ký công khai mới có vai trò `customer`. Đã có giao diện quản trị riêng tại `/admin`; admin có API tạo tài khoản với vai trò được chỉ định, xem danh sách, sửa vai trò và xóa tài khoản.

## Cấu trúc project

Luồng dữ liệu: **trình duyệt → giao diện Next.js → REST API NestJS (`/api`) → Mongoose → MongoDB**. Các màn hình dữ liệu hiện gọi API bằng `fetch` trong client component.

### Cây thư mục đầy đủ

Cây dưới đây liệt kê các file mã nguồn, cấu hình, tài nguyên và tài liệu hiện có, bao gồm khu quản trị và luồng quên mật khẩu đã được bổ sung trong project. Không liệt kê dữ liệu nội bộ `.git/`, thư viện cài đặt hoặc kết quả build như `node_modules/`, `.next/`, `dist/`.

```text
collectly-store/
├── README.md                                  # README gốc của project
├── PROJECT_OVERVIEW.md                         # Tài liệu tổng quan và cấu trúc chi tiết
├── backend/                                   # NestJS REST API
│   ├── .env.example                           # Mẫu biến môi trường backend
│   ├── .gitignore                             # Quy tắc bỏ qua file của backend
│   ├── .prettierrc                            # Cấu hình định dạng mã
│   ├── README.md                              # Tài liệu trong thư mục backend
│   ├── eslint.config.mjs                      # Cấu hình ESLint
│   ├── nest-cli.json                          # Cấu hình Nest CLI
│   ├── package.json                           # Dependency và script backend
│   ├── package-lock.json                      # Khóa phiên bản dependency
│   ├── tsconfig.json                          # Cấu hình TypeScript
│   ├── tsconfig.build.json                    # Cấu hình TypeScript khi build
│   ├── src/
│   │   ├── main.ts                            # Khởi động API, CORS, validation
│   │   ├── app.module.ts                      # Module gốc, kết nối MongoDB
│   │   ├── app.controller.ts                  # Endpoint gốc của API
│   │   ├── app.controller.spec.ts             # Unit test controller gốc
│   │   ├── app.service.ts                     # Service gốc
│   │   ├── auth/                              # Xác thực và khôi phục mật khẩu
│   │   │   ├── auth.controller.ts             # Endpoint đăng nhập, đăng ký, reset mật khẩu
│   │   │   ├── auth.module.ts                 # Ghép thành phần module auth
│   │   │   ├── auth.service.ts                # Xử lý nghiệp vụ xác thực
│   │   │   ├── smtp-mailer.service.ts         # Gửi mã khôi phục mật khẩu qua SMTP
│   │   │   └── dto/
│   │   │       ├── create-account.dto.ts      # Dữ liệu admin tạo tài khoản
│   │   │       ├── forgot-password.dto.ts     # Dữ liệu yêu cầu khôi phục mật khẩu
│   │   │       ├── login.dto.ts               # Dữ liệu đăng nhập
│   │   │       ├── register.dto.ts            # Dữ liệu đăng ký
│   │   │       ├── reset-password.dto.ts      # Dữ liệu đặt lại mật khẩu
│   │   │       └── verify-reset-otp.dto.ts    # Dữ liệu xác minh OTP khôi phục
│   │   ├── categories/                        # Quản lý danh mục
│   │   │   ├── categories.controller.ts       # Endpoint danh mục
│   │   │   ├── categories.module.ts           # Đăng ký thành phần module
│   │   │   ├── categories.service.ts          # Truy vấn và xử lý danh mục
│   │   │   ├── categories.service.spec.ts     # Unit test xử lý lỗi ghi danh mục
│   │   │   ├── category-image.ts              # Quy tắc URL ảnh Cloudinary hoặc rỗng
│   │   │   ├── dto/
│   │   │   │   ├── category-image.spec.ts      # Unit test validation ảnh
│   │   │   │   ├── create-category.dto.ts     # Dữ liệu tạo danh mục
│   │   │   │   └── update-category.dto.ts     # Dữ liệu sửa danh mục
│   │   │   └── schemas/
│   │   │       └── category.schema.ts         # Schema MongoDB của danh mục
│   │   ├── locations/                         # Tra cứu địa giới hành chính (ViettelPost)
│   │   │   ├── locations.controller.ts        # Endpoint lấy danh sách tỉnh/thành, phường/xã
│   │   │   ├── locations.module.ts            # Đăng ký thành phần module locations
│   │   │   ├── locations.service.ts           # Gọi API ngoài, cache TTL và chuẩn hóa dữ liệu
│   │   │   ├── locations.service.spec.ts      # Unit test LocationsService và LocationsController
│   │   │   ├── locations.types.ts             # Kiểu dữ liệu Tỉnh/TP và Phường/Xã
│   │   │   └── viettelpost.client.ts          # HTTP client dùng chung cho API ViettelPost
│   │   ├── shipping/                          # Tra cứu cước vận chuyển (ViettelPost)
│   │   │   ├── dto/
│   │   │   │   ├── calculate-shipping-price.dto.ts # Dữ liệu tra cứu cước theo địa chỉ chi tiết
│   │   │   │   └── calculate-shipping-price-by-ids.dto.ts # Dữ liệu tính cước theo ID địa giới
│   │   │   ├── shipping.controller.ts         # Endpoint tính cước vận chuyển
│   │   │   ├── shipping.module.ts             # Đăng ký thành phần module shipping
│   │   │   ├── shipping.service.ts            # Gọi getPriceAllNlp và chuẩn hóa kết quả
│   │   │   ├── shipping.service.spec.ts       # Unit test ShippingService và ShippingController
│   │   │   └── shipping.types.ts              # Kiểu dữ liệu cước và địa chỉ chuẩn hóa
│   │   ├── common/
│   │   │   └── auth/                          # Thành phần xác thực dùng chung
│   │   │       ├── admin.guard.ts             # Kiểm tra quyền admin
│   │   │       ├── jwt-auth.guard.ts          # Kiểm tra Bearer token
│   │   │       └── jwt.ts                    # Ký và xác minh JWT
│   │   ├── products/                          # Quản lý sản phẩm
│   │   │   ├── products.controller.ts         # Endpoint sản phẩm
│   │   │   ├── products.module.ts             # Đăng ký thành phần module
│   │   │   ├── products.service.ts            # Truy vấn và xử lý sản phẩm
│   │   │   ├── dto/
│   │   │   │   ├── create-product.dto.ts      # Dữ liệu tạo sản phẩm
│   │   │   │   ├── product-variant.dto.ts     # Dữ liệu biến thể sản phẩm
│   │   │   │   └── update-product.dto.ts      # Dữ liệu sửa sản phẩm
│   │   │   └── schemas/
│   │   │       └── product.schema.ts          # Schema sản phẩm và biến thể
│   │   └── users/                             # Hồ sơ và quản trị tài khoản
│   │       ├── users.controller.ts            # Endpoint hồ sơ/tài khoản
│   │       ├── users.module.ts                # Đăng ký thành phần module
│   │       ├── users.service.ts               # Truy vấn và xử lý tài khoản
│   │       ├── dto/
│   │       │   ├── delete-accounts.dto.ts     # Danh sách tài khoản cần xóa
│   │       │   ├── update-account-role.dto.ts # Dữ liệu thay đổi vai trò
│   │       │   └── update-profile.dto.ts      # Dữ liệu cập nhật hồ sơ
│   │       └── schemas/
│   │           └── user.schema.ts             # Schema người dùng
│   └── test/
│       ├── app.e2e-spec.ts                    # Kiểm thử e2e API gốc
│       └── jest-e2e.json                      # Cấu hình Jest e2e
├── database/
│   └── db.js                                 # Script mongosh tạo collection/validator/index
└── frontend/                                  # Next.js App Router
    ├── .env.example                           # Mẫu biến môi trường frontend
    ├── .gitignore                             # Quy tắc bỏ qua file của frontend
    ├── AGENTS.md                              # Hướng dẫn cho agent làm việc trong frontend
    ├── README.md                              # Tài liệu trong thư mục frontend
    ├── eslint.config.mjs                      # Cấu hình ESLint
    ├── next.config.ts                         # Cấu hình Next.js và Tailwind/Turbopack
    ├── package.json                           # Dependency và script frontend
    ├── package-lock.json                      # Khóa phiên bản dependency
    ├── tsconfig.json                          # TypeScript và alias @/*
    ├── public/                                # Tài nguyên tĩnh
    │   ├── file.svg
    │   ├── globe.svg
    │   ├── next.svg
    │   ├── vercel.svg
    │   └── window.svg
    └── src/
        ├── app/                               # Route, layout và tài nguyên toàn cục
        │   ├── favicon.ico                    # Biểu tượng website
        │   ├── globals.css                    # CSS toàn cục
        │   ├── layout.tsx                     # Layout gốc và metadata
        │   ├── page.tsx                       # Trang chủ /
        │   ├── admin/                         # Khu quản trị
        │   │   ├── layout.tsx                 # Layout cấp admin
        │   │   ├── page.tsx                   # /admin → /admin/dashboard
        │   │   ├── login/
        │   │   │   └── page.tsx               # /admin/login
        │   │   └── (protected)/               # Nhóm route quản trị cần đăng nhập
        │   │       ├── layout.tsx             # Bọc nội dung bằng AdminShell
        │   │       ├── accounts/
        │   │       │   ├── page.tsx           # /admin/accounts
        │   │       │   └── new/
        │   │       │       └── page.tsx       # /admin/accounts/new
        │   │       ├── categories/
        │   │       │   └── page.tsx           # /admin/categories
        │   │       ├── dashboard/
        │   │       │   └── page.tsx           # /admin/dashboard
        │   │       └── products/
        │   │           └── page.tsx           # /admin/products
        │   ├── categories/
        │   │   └── page.tsx                   # /categories
        │   ├── forgot-password/
        │   │   └── page.tsx                   # /forgot-password
        │   ├── login/
        │   │   └── page.tsx                   # /login
        │   ├── products/
        │   │   ├── page.tsx                   # /products
        │   │   └── [id]/
        │   │       └── page.tsx               # /products/:id
        │   ├── register/
        │   │   └── page.tsx                   # /register
        │   └── users/
        │       └── page.tsx                   # /users
        ├── components/                        # Thành phần giao diện dùng chung
        │   ├── feedback.tsx                   # Thông báo tải và lỗi
        │   ├── site-footer.tsx                # Footer website
        │   └── site-header.tsx                # Header và điều hướng
        ├── features/                          # Tổ chức mã theo chức năng
        │   ├── admin/
        │   │   ├── admin-accounts.tsx         # Danh sách/tạo tài khoản, sửa quyền, xóa
        │   │   ├── admin-categories.tsx       # Giao diện quản lý danh mục
        │   │   ├── admin-dashboard.tsx        # Giao diện tổng quan quản trị
        │   │   ├── admin-products.tsx         # Giao diện quản lý sản phẩm
        │   │   ├── admin-shell.tsx            # Khung điều hướng và kiểm tra phiên admin
        │   │   └── api.ts                     # Hàm gọi API quản trị
        │   ├── auth/
        │   │   ├── api.ts                     # Hàm gọi API xác thực
        │   │   ├── auth-form.tsx              # Form đăng ký/đăng nhập
        │   │   ├── forgot-password-form.tsx   # Form khôi phục mật khẩu qua OTP
        │   │   └── types.ts                   # Kiểu dữ liệu phiên đăng nhập
        │   ├── categories/
        │   │   ├── api.ts                     # Hàm gọi API danh mục
        │   │   ├── category-list.tsx          # Hiển thị danh sách danh mục
        │   │   ├── category-list.css          # CSS hàng ngang cuộn và ô ảnh dự phòng
        │   │   └── types.ts                   # Kiểu dữ liệu danh mục
        │   ├── products/
        │   │   ├── api.ts                     # Hàm gọi API sản phẩm
        │   │   ├── product-detail.tsx         # Giao diện chi tiết sản phẩm
        │   │   ├── product-list.tsx           # Giao diện danh sách sản phẩm
        │   │   └── types.ts                   # Kiểu dữ liệu sản phẩm/biến thể
        │   └── users/
        │       ├── api.ts                     # Hàm gọi API hồ sơ
        │       ├── profile.tsx                # Giao diện hồ sơ cá nhân
        │       └── types.ts                   # Kiểu dữ liệu người dùng
        └── lib/
            └── api.ts                         # Fetch chung, gắn token, xử lý lỗi
```

### Cách tổ chức mã nguồn

| Nhóm file / thư mục       | Vai trò                                                         |
| ------------------------- | --------------------------------------------------------------- |
| Backend `*.module.ts`     | Đăng ký controller, service và model; ghép các module nghiệp vụ |
| Backend `*.controller.ts` | Khai báo HTTP endpoint, nhận dữ liệu và áp dụng guard           |
| Backend `*.service.ts`    | Xử lý nghiệp vụ, truy vấn database hoặc gọi dịch vụ gửi email   |
| Backend `dto/`            | Khai báo cấu trúc và validation dữ liệu đầu vào                 |
| Backend `schemas/`        | Định nghĩa document, trường dữ liệu và index bằng Mongoose      |
| Backend `common/auth/`    | JWT, xác thực và phân quyền dùng chung                          |
| Frontend `app/`           | Tổ chức URL và layout bằng Next.js App Router                   |
| Frontend `features/`      | Giao diện, hàm API và kiểu dữ liệu của từng chức năng           |
| Frontend `components/`    | Thành phần giao diện dùng chung giữa các trang                  |
| Frontend `lib/api.ts`     | Chuẩn hóa URL API, gửi token, đọc phản hồi và lỗi               |
| `database/db.js`          | Thiết kế collection, validator và index trong mongosh           |

Trong App Router, `(protected)` là route group nên không xuất hiện trong URL; `[id]` là đoạn đường dẫn động. Việc đặt tên nhóm `(protected)` không tự bảo vệ API: quyền truy cập còn được kiểm tra trong giao diện quản trị và các guard ở backend.

Các file môi trường riêng như `backend/.env`, `frontend/.env.local` được tạo theo hướng dẫn cài đặt và không liệt kê trong cây mã nguồn; `backend/.env` đã có trên máy ở đợt kiểm thử gần nhất. `node_modules/`, `.next/`, `dist/`, `coverage/` là các thư mục có thể phát sinh khi cài thư viện, build hoặc chạy kiểm thử.

## Các trang giao diện

Địa chỉ mặc định: `http://localhost:3000`.

| Đường dẫn                 | Nội dung                                                |
| ------------------------- | ------------------------------------------------------- |
| `/`                       | Trang chủ và danh sách sản phẩm                         |
| `/products`               | Danh sách sản phẩm đang hoạt động                       |
| `/products?category=<id>` | Sản phẩm lọc theo ID danh mục                           |
| `/products/[id]`          | Chi tiết theo MongoDB ObjectId                          |
| `/categories`             | Danh sách danh mục                                      |
| `/register`               | Đăng ký tài khoản                                       |
| `/login`                  | Đăng nhập                                               |
| `/users`                  | Hồ sơ; chuyển sang đăng nhập nếu chưa có token          |
| `/forgot-password`        | Yêu cầu OTP và đặt lại mật khẩu                         |
| `/admin`                  | Chuyển đến dashboard quản trị                           |
| `/admin/login`            | Đăng nhập quản trị                                      |
| `/admin/dashboard`        | Tổng quan quản trị                                      |
| `/admin/categories`       | Tất cả danh mục: danh sách có ảnh, sửa và xóa           |
| `/admin/categories/new`   | Thêm danh mục, upload file ảnh hoặc nhập URL Cloudinary |
| `/admin/products`         | Quản lý sản phẩm                                        |
| `/admin/accounts`         | Quản lý tài khoản                                       |
| `/admin/accounts/new`     | Tạo tài khoản trong khu quản trị                        |

## Cơ sở dữ liệu

### Collection đang được backend sử dụng

Schema thực thi nằm trong `backend/src/*/schemas/`.

| Collection   | Các trường chính                                                                                                    | Quan hệ / ràng buộc                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `categories` | `name`, `slug`, `parentId`, `image`, `order`, `createdAt`, `updatedAt`                                              | `slug` duy nhất; `parentId` lưu ObjectId danh mục cha hoặc `null`                   |
| `products`   | `name`, `slug`, `categoryId`, `description`, `isActive`, `variants`, `createdAt`, `updatedAt`                       | `slug` duy nhất; `categoryId` tham chiếu `Category`, có index; ít nhất một biến thể |
| `users`      | `name`, `email`, `username`, `passwordHash`, `phone`, `role`, `addresses`, các trường OTP, `createdAt`, `updatedAt` | `email` và `username` có unique sparse index; vai trò `customer` hoặc `admin`       |

Biến thể được nhúng trong `products.variants`:

| Trường    | Kiểu dữ liệu         | Ý nghĩa                                                                                 |
| --------- | -------------------- | --------------------------------------------------------------------------------------- |
| `sku`     | String, bắt buộc     | Mã phiên bản                                                                            |
| `color`   | Object, bắt buộc     | `name`, mã `hex` dạng `#RRGGBB` và mảng `images` có ít nhất một phần tử `{ url, alt? }` |
| `options` | Object, tùy chọn     | Cấu hình linh hoạt, ví dụ RAM hoặc dung lượng                                           |
| `price`   | Number ≥ 0, bắt buộc | Giá bán                                                                                 |
| `stock`   | Number ≥ 0, bắt buộc | Tồn kho                                                                                 |

`users.addresses` là mảng địa chỉ gồm `receiver`, `phone`, `detail`, `isDefault`. Schema đã có trường này nhưng API hồ sơ hiện chỉ cho sửa `name`, `phone`.

### Thiết kế trong `database/db.js`

Script chọn database `collectly-store`, tạo validator `$jsonSchema` cho **5 collection**:

- `categories`, `products`, `users`: danh mục, sản phẩm, người dùng.
- `carts`: người dùng và các dòng hàng gồm `productId`, `sku`, `quantity`.
- `orders`: người mua, dòng hàng, địa chỉ giao hàng, tổng tiền, phương thức thanh toán và trạng thái.
- Phương thức thanh toán trong thiết kế: `cod`, `bank`.
- Trạng thái đơn trong thiết kế: `pending`, `confirmed`, `shipping`, `delivered`, `cancelled`.

Index trong script: `categories.slug`, `products.slug`, `users.email`, `carts.userId` duy nhất; index `products.categoryId`; index ghép `{ userId: 1, createdAt: -1 }` cho đơn hàng.

**Điểm cần đối chiếu:** backend sản phẩm hiện đã dùng `color` object và `options` như thiết kế script. Tuy nhiên, kiểu dữ liệu và trang chi tiết sản phẩm của frontend vẫn dùng `color` dạng chuỗi và `storage`; cần đồng bộ trong nhiệm vụ riêng trước khi khẳng định luồng sản phẩm hoàn chỉnh. Script bắt buộc `categories.image`, trong khi DTO cho phép bỏ qua và schema mặc định chuỗi rỗng; script yêu cầu `users.email`, còn backend hỗ trợ tài khoản chỉ có username.

Với database mới để chạy ứng dụng, có thể để Mongoose tạo các collection đang sử dụng. Trước khi áp dụng `database/db.js`, đối chiếu validator với dữ liệu thực tế, đặc biệt tài khoản username. Script tạo cấu trúc và index, **không chèn dữ liệu mẫu**, không tự cập nhật validator cho collection đã tồn tại. Không chạy lại script trong các đợt kiểm chứng danh mục.

## Cài đặt và chạy

### 1. Chuẩn bị

- Node.js **20.19.0 trở lên** và npm (theo yêu cầu Node.js của Next.js, NestJS và Mongoose trong lockfile).
- MongoDB chạy cục bộ hoặc chuỗi kết nối MongoDB Atlas.
- Tùy chọn: MongoDB Compass/mongosh để xem dữ liệu, cấp quyền admin; Postman để gọi API quản trị.

### 2. Cấu hình môi trường

Máy đã dùng để kiểm chứng có MongoDB 9.0.8 và `backend/.env` được cấu hình. Khi chạy lại trên máy này, **giữ nguyên `.env`, không sao chép đè hoặc sinh lại các khóa bí mật**. Các lệnh tạo file dưới đây chỉ dành cho môi trường mới chưa có cấu hình.

Chạy từ thư mục gốc bằng PowerShell trên môi trường mới:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

Trên macOS/Linux:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Nếu đã có cấu hình riêng, chỉnh sửa trực tiếp thay vì sao chép đè.

Nội dung `backend/.env` cho MongoDB cục bộ:

```dotenv
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/collectly-store
FRONTEND_URL=http://localhost:3000
JWT_SECRET=thay-bang-chuoi-bi-mat-ngau-nhien-du-dai
OTP_HASH_SECRET=thay-bang-chuoi-bi-mat-khac
```

Nội dung `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

| Biến                                                                               | Ý nghĩa                         | Hành vi hiện tại                                                                                |
| ---------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `PORT`                                                                             | Cổng backend                    | Mặc định `4000`                                                                                 |
| `MONGODB_URI`                                                                      | Kết nối database                | Nếu trống/không có, dùng `mongodb://127.0.0.1:27017/collectly-store`                            |
| `FRONTEND_URL`                                                                     | Origin được CORS cho phép       | Mặc định `http://localhost:3000`                                                                |
| `JWT_SECRET`                                                                       | Khóa ký/xác minh JWT            | Cần cấu hình để đăng ký/đăng nhập hoạt động                                                     |
| `OTP_HASH_SECRET`                                                                  | Khóa băm OTP                    | Mã nguồn dùng `JWT_SECRET` nếu biến này không có; máy kiểm thử đã có khóa riêng                 |
| `NEXT_PUBLIC_API_URL`                                                              | Địa chỉ API frontend gọi tới    | Hàm API tự bổ sung `/api` nếu chưa có                                                           |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Gửi email OTP                   | Cần thông tin thật để kiểm chứng gửi email; các giá trị mẫu được bỏ qua trong nhiệm vụ danh mục |
| `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`                                 | Tích hợp đăng ký Google         | Có mã nguồn, chưa kiểm chứng trong nhiệm vụ danh mục                                            |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`             | Upload ảnh sản phẩm và danh mục | API multipart upload trả URL Cloudinary; trường `image` danh mục lưu URL hoặc rỗng              |

Nếu dùng Atlas, thay `MONGODB_URI` bằng chuỗi kết nối của bạn và chỉ rõ database cần dùng.

### 3. Cài thư viện

```bash
cd backend
npm ci
cd ../frontend
npm ci
```

Hai thư mục đã có lockfile, nên có thể dùng `npm ci` để cài theo phiên bản đã khóa.

### 4. Chạy môi trường phát triển

Mở hai terminal từ thư mục gốc.

**Terminal 1 — backend:**

```bash
cd backend
npm run start:dev
```

**Terminal 2 — frontend:**

```bash
cd frontend
npm run dev
```

- Giao diện: `http://localhost:3000`.
- API: `http://localhost:4000/api`.
- Kiểm tra backend: `GET http://localhost:4000/api` trả chuỗi `Hello World!`.

Database mới chưa có sản phẩm/danh mục sẽ hiển thị trạng thái trống. Tạo dữ liệu bằng API theo hướng dẫn bên dưới.

### 5. Chạy bản build

Mở hai terminal tại thư mục gốc, mỗi dịch vụ chỉ chạy một phiên trên cổng tương ứng.

**Terminal backend:**

```powershell
cd backend
npm run build
npm run start:prod
```

**Terminal frontend:**

```powershell
cd frontend
npm run build
npm start
```

Sau khi đã có bản build và không sửa mã nguồn, chỉ cần chạy lại lệnh start tương ứng. Không chạy đồng thời chế độ dev và bản build trên cùng cổng. Giữ terminal mở trong khi dùng ứng dụng, nhấn `Ctrl + C` tại terminal đó để dừng.

Kiểm tra `http://localhost:4000/api` trả `Hello World!`, sau đó mở `http://localhost:3000/categories` hoặc `/admin`. Nếu báo `EADDRINUSE`, kiểm tra phiên đang chạy và dừng đúng phiên của project trước khi khởi động lại; không cần build lại chỉ để giải phóng cổng.

## Danh sách API

Base URL: `http://localhost:4000/api`. Body dùng `Content-Type: application/json`. `:id` là MongoDB ObjectId của bản ghi. Bảng dưới ghi đường dẫn đầy đủ từ host, không nối thêm `/api` lần nữa.

| Phương thức | Endpoint                                     | Quyền        | Chức năng                                                                               |
| ----------- | -------------------------------------------- | ------------ | --------------------------------------------------------------------------------------- |
| GET         | `/api`                                       | Công khai    | Trả chuỗi `Hello World!`                                                                |
| POST        | `/api/auth/register`                         | Công khai    | Đăng ký, trả token và tài khoản                                                         |
| POST        | `/api/auth/login`                            | Công khai    | Đăng nhập, trả token và tài khoản                                                       |
| POST        | `/api/auth/google/register`                  | Công khai    | Xác minh credential Google theo cấu hình                                                |
| POST        | `/api/auth/forgot-password`                  | Công khai    | Yêu cầu gửi mã OTP                                                                      |
| POST        | `/api/auth/verify-reset-otp`                 | Công khai    | Xác minh OTP khôi phục                                                                  |
| POST        | `/api/auth/reset-password`                   | Công khai    | Đặt lại mật khẩu bằng OTP                                                               |
| POST        | `/api/auth/admin/accounts`                   | Admin        | Tạo tài khoản với vai trò chỉ định                                                      |
| GET         | `/api/users`                                 | Admin        | Danh sách tài khoản                                                                     |
| PATCH       | `/api/users/:id/role`                        | Admin        | Cập nhật vai trò                                                                        |
| DELETE      | `/api/users/bulk`                            | Admin        | Xóa tài khoản được chọn, loại trừ tài khoản đang thao tác                               |
| GET         | `/api/users/me`                              | Đã đăng nhập | Xem hồ sơ của mình                                                                      |
| PATCH       | `/api/users/me`                              | Đã đăng nhập | Sửa tên, số điện thoại                                                                  |
| GET         | `/api/categories`                            | Công khai    | Danh sách danh mục                                                                      |
| POST        | `/api/categories/upload`                     | Admin        | Upload một ảnh qua field `file`, JPEG/PNG/WebP tối đa 5 MB; trả 200 `{ url, publicId }` |
| GET         | `/api/categories/:id`                        | Công khai    | Chi tiết danh mục                                                                       |
| POST        | `/api/categories`                            | Admin        | Tạo danh mục                                                                            |
| PATCH       | `/api/categories/:id`                        | Admin        | Cập nhật danh mục                                                                       |
| DELETE      | `/api/categories/:id`                        | Admin        | Xóa danh mục                                                                            |
| GET         | `/api/products`                              | Công khai    | Mặc định sản phẩm đang hoạt động; có `categoryId`, `name`, `search`, `includeInactive`  |
| GET         | `/api/products/:id`                          | Công khai    | Chi tiết sản phẩm                                                                       |
| POST        | `/api/products`                              | Admin        | Tạo sản phẩm                                                                            |
| PATCH       | `/api/products/:id`                          | Admin        | Cập nhật sản phẩm                                                                       |
| DELETE      | `/api/products/:id`                          | Admin        | Xóa sản phẩm                                                                            |
| POST        | `/api/products/upload`                       | Admin        | Upload một ảnh, multipart field `file`                                                  |
| POST        | `/api/products/upload-multiple`              | Admin        | Upload tối đa 10 ảnh, multipart field `files`                                           |
| GET         | `/api/locations/provinces`                   | Công khai    | Lấy danh sách Tỉnh/TP từ ViettelPost (`?search=`, `?refresh=true`)                      |
| GET         | `/api/locations/wards`                       | Công khai    | Lấy danh sách Phường/Xã theo `?provinceId=` (`?search=`, `?refresh=true`)               |
| GET         | `/api/locations/provinces/:provinceId/wards` | Công khai    | Alias lấy danh sách Phường/Xã theo `:provinceId`                                        |
| POST        | `/api/shipping/prices`                       | Công khai    | Tra cứu danh sách dịch vụ và giá cước vận chuyển (`getPriceAllNlp`)                     |
| POST        | `/api/shipping/price`                        | Công khai    | Tính cước vận chuyển theo ID địa giới và mã dịch vụ (`getPrice`)                        |

API xóa danh mục trả `{ "deleted": true }`; xóa sản phẩm có thêm `message` và `id`. Danh sách trả mảng trực tiếp, chưa phân trang. API chi tiết sản phẩm hiện chưa kiểm tra `isActive`; danh sách mặc định lọc trạng thái nhưng có thể bỏ lọc qua `includeInactive=true`. Bảng này mô tả endpoint theo mã nguồn; chỉ các trường hợp trong bảng kiểm chứng HTTP danh mục phía trên đã được xác nhận trong phạm vi báo cáo.

### Ví dụ đăng ký và đăng nhập

Body đăng ký:

```json
{
  "name": "Nguyễn Minh Anh",
  "email": "admin@example.com",
  "password": "MatKhauDemo123"
}
```

Ví dụ trên dùng email; mã nguồn cũng hỗ trợ username. Cần gửi đúng một trong hai trường `email` hoặc `username`, mật khẩu ít nhất 8 ký tự; `name` tùy chọn, nếu gửi phải có ít nhất 2 ký tự. Đăng nhập dùng cùng định danh và mật khẩu. Với ví dụ email trên, cả hai trả về dạng:

```json
{
  "accessToken": "<jwt-token>",
  "user": {
    "id": "<user-id>",
    "name": "Nguyễn Minh Anh",
    "email": "admin@example.com",
    "role": "customer"
  }
}
```

Để gọi API được bảo vệ, thêm header:

```http
Authorization: Bearer <accessToken>
```

## Tạo admin và dữ liệu ban đầu

1. Đăng ký qua `/register` hoặc `POST /api/auth/register`.
2. Mở mongosh/Compass, chọn đúng database trong `MONGODB_URI`, rồi cấp quyền cho tài khoản vừa tạo:

```javascript
use("collectly-store");
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } });
```

3. Đăng xuất và đăng nhập lại để nhận token có vai trò `admin`, vì vai trò được lưu trong JWT.
4. Dùng token mới gọi `POST /api/categories`, ví dụ:

```json
{
  "name": "Điện thoại",
  "slug": "dien-thoai",
  "parentId": null,
  "image": "",
  "order": 1
}
```

5. Nếu cần thêm sản phẩm, tạo danh mục con qua `POST /api/categories`, đặt `parentId` bằng `_id` danh mục cha vừa tạo, ví dụ tên `Điện thoại demo`, slug `dien-thoai-demo-category`, image `""`. Lấy `_id` **danh mục con** cho bước tiếp theo, vì backend sản phẩm hiện không cho chọn danh mục gốc.

6. Gửi `POST /api/products` theo DTO backend hiện tại:

```json
{
  "name": "Điện thoại demo",
  "slug": "dien-thoai-demo",
  "categoryId": "<ObjectId-danh-muc-con>",
  "description": "Sản phẩm mẫu để kiểm tra giao diện.",
  "isActive": true,
  "variants": [
    {
      "sku": "PHONE-DEMO-BLK-256",
      "options": { "storage": "256GB" },
      "color": {
        "name": "Đen",
        "hex": "#000000",
        "images": [
          {
            "url": "https://res.cloudinary.com/demo/image/upload/sample.jpg",
            "alt": "Ảnh minh họa demo"
          }
        ]
      },
      "price": 15000000,
      "stock": 10
    }
  ]
}
```

Thay `categoryId` bằng ObjectId danh mục con thực gồm 24 ký tự hex. Đây là ví dụ đối chiếu mã nguồn backend, chưa được chạy như một ca kiểm thử sản phẩm trong nhiệm vụ danh mục. Frontend sản phẩm còn dùng kiểu biến thể cũ nên chưa thể khẳng định luồng hiển thị chi tiết tương thích hoàn toàn.

7. Mở `/categories` để kiểm tra danh mục; vào `/users` để xem hồ sơ. Các dữ liệu tạm phục vụ kiểm thử trước đây đã được xóa, không có tài khoản kiểm thử mặc định để sử dụng lại.

## Các lệnh phát triển và kiểm thử

### Backend — chạy trong `backend/`

| Lệnh                  | Mục đích                                 |
| --------------------- | ---------------------------------------- |
| `npm run start:dev`   | Chạy API, theo dõi thay đổi mã nguồn     |
| `npm run start:debug` | Chế độ debug và watch                    |
| `npm run build`       | Biên dịch vào `dist/`                    |
| `npm run start:prod`  | Chạy bản build bằng `node dist/main`     |
| `npm run lint`        | Kiểm tra ESLint, tự sửa lỗi có thể sửa   |
| `npm run format`      | Định dạng mã nguồn và test bằng Prettier |
| `npm test`            | Unit test                                |
| `npm run test:watch`  | Unit test ở chế độ watch                 |
| `npm run test:cov`    | Test và thu thập coverage                |
| `npm run test:e2e`    | E2e test theo `test/jest-e2e.json`       |

Test hiện có gồm unit test `AppController`, unit test xử lý lỗi tạo/sửa danh mục và validation ảnh, cùng e2e test phản hồi `Hello World!`. Lần chạy unit test gần nhất qua 3 suite với 25 test; chưa kiểm thử đầy đủ nghiệp vụ auth, sản phẩm, danh mục và hồ sơ qua API thật. E2e khởi tạo `AppModule` nên cần MongoDB truy cập được. Test không gọi bootstrap ở `main.ts`, vì vậy kiểm tra `/`; server thật sử dụng `/api`.

### Frontend — chạy trong `frontend/`

| Lệnh            | Mục đích                   |
| --------------- | -------------------------- |
| `npm run dev`   | Chạy môi trường phát triển |
| `npm run build` | Build frontend             |
| `npm start`     | Chạy bản đã build          |
| `npm run lint`  | Kiểm tra ESLint            |

Frontend chưa cấu hình script test tự động. Để chạy bản build: thực hiện `npm run build` rồi `npm run start:prod` ở backend; `npm run build` rồi `npm start` ở frontend. Vẫn cần cấu hình môi trường và MongoDB.

## Phạm vi chưa hoàn thiện

- Giỏ hàng, tạo đơn, thanh toán, theo dõi đơn mới có thiết kế trong `database/db.js`; chưa có module API hoặc trang tương ứng. Nút đặt hàng trên trang chi tiết đang bị vô hiệu hóa.
- Lint riêng 6 file frontend trong đợt 06/12/2026 đạt, gồm `admin-categories.tsx` và `admin-shell.tsx`. Không chạy lại lint toàn project; lỗi `admin-accounts.tsx`/`admin-products.tsx` từng được ghi ở đợt cũ chưa được xử lý trong nhiệm vụ này. Frontend build/type-check còn lỗi đơn hàng và payments như báo cáo mới ở trên.
- Frontend sản phẩm còn khai báo `color` dạng chuỗi/`storage`, khác với backend `color` object/`options`; cần đồng bộ và kiểm chứng riêng. Giao diện admin hiện có nhưng chưa được kiểm thử đầy đủ trong báo cáo này.
- Chưa có phân trang hoặc bộ lọc giá/cấu hình; backend đã có tìm tên sản phẩm bằng `name`/`search`.
- Backend đã có upload Cloudinary cho sản phẩm, nhưng chưa kiểm chứng upload thật trong các đợt này; frontend khách hàng chưa hiển thị bộ ảnh theo thiết kế backend. Chưa có giao diện quản lý địa chỉ.
- Đã có quên mật khẩu/OTP trong mã nguồn, nhưng SMTP đang được mô tả là giá trị mẫu ở môi trường kiểm thử; chưa kiểm chứng gửi email thật. Đăng ký Google cũng chưa kiểm chứng. Chưa có refresh token; đăng xuất hiện xóa phiên trong trình duyệt.
- Cần đối chiếu `database/db.js` với hỗ trợ tài khoản username và các schema đang chạy trước khi áp dụng validator thủ công.
- Backend sản phẩm đã kiểm tra danh mục tồn tại và là danh mục con. Phần danh mục chưa kiểm tra đầy đủ quan hệ cha/con hoặc xử lý bản ghi liên quan khi xóa.
- SKU được kiểm tra trùng trong logic service, nhưng chưa có unique index ở schema để bảo đảm dưới các yêu cầu ghi đồng thời; chưa kiểm chứng tình huống đồng thời trong phạm vi này.
- Chưa có Docker hoặc cấu hình CI/CD trong repository.

## Lỗi thường gặp

| Hiện tượng                         | Cách kiểm tra / xử lý                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Không kết nối được MongoDB         | Kiểm tra dịch vụ, URI, tên database; với Atlas kiểm tra tài khoản và quyền truy cập mạng                                                                |
| Đăng ký/đăng nhập lỗi `JWT_SECRET` | Điền khóa trong `backend/.env`, khởi động lại backend                                                                                                   |
| Frontend không tải dữ liệu         | Kiểm tra backend và `NEXT_PUBLIC_API_URL` đúng host/cổng                                                                                                |
| Lỗi CORS                           | Đặt `FRONTEND_URL` đúng origin frontend, gồm giao thức và cổng                                                                                          |
| Cổng bị chiếm (`EADDRINUSE`)       | Dừng tiến trình chiếm cổng hoặc đổi cổng; cập nhật URL API/CORS tương ứng                                                                               |
| API trả `401`                      | Kiểm tra Bearer token; đăng nhập lại nếu hết hạn                                                                                                        |
| API quản trị trả `403`             | Kiểm tra vai trò; đăng nhập lại sau khi cấp quyền admin                                                                                                 |
| Document bị từ chối do validation  | Đối chiếu validator trong database với DTO/schema hiện tại; `variants[].color` backend là object, tài khoản backend có thể dùng username không có email |
| Trùng khóa `E11000`                | Kiểm tra email hoặc slug đã tồn tại                                                                                                                     |
| Không thấy sản phẩm                | Kiểm tra dữ liệu, `isActive`, `categoryId` đang lọc                                                                                                     |
| Sửa `.env` chưa có tác dụng        | Khởi động lại server; build lại frontend khi đổi biến `NEXT_PUBLIC_*` nếu chạy từ bản build                                                             |
