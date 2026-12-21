# Collectly Store

Website thương mại điện tử bán thiết bị công nghệ, xây dựng trong học phần **Cơ sở dữ liệu phi quan hệ (NoSQL)**. Project gồm giao diện khách hàng bằng Next.js, REST API bằng NestJS và cơ sở dữ liệu MongoDB.

Hệ thống triển khai đủ 41 use case trong tài liệu đặc tả: mua hàng phía khách (tìm kiếm/lọc, giỏ hàng, yêu thích, đặt hàng, thanh toán SePay/COD, theo dõi đơn, huỷ, đổi/trả, hoàn tiền, đánh giá, thông báo, chat) và trang quản trị phân quyền theo nhân viên (đơn hàng, vận đơn ViettelPost, đối soát giao dịch, hoàn tiền, sản phẩm/danh mục/thương hiệu/tồn kho, khuyến mãi, banner, chiến dịch, miễn phí vận chuyển, khách hàng, nhân viên, báo cáo, nhật ký hoạt động). Xem mục mới nhất bên dưới.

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

## Trang thanh toán VietQR theo phong cách website (11/12/2026)

### Phần đã làm
- Làm lại `/thanh-toan/[orderId]` (trước đó bố cục lệch: tiêu đề và mã đơn tách hai bên, nội dung dồn sát mép trái):
  - Đầu trang: "Đơn hàng {mã}" màu cam, tiêu đề lớn "Quét mã để thanh toán.", câu hướng dẫn.
  - Khối xám bo 28px: bên trái mã QR trong khung trắng, "Đang chờ thanh toán" có chấm xanh nhấp nháy, đồng hồ "Mã hết hạn sau mm:ss" (đỏ khi còn ≤ 2 phút); bên phải số tiền lớn, ngân hàng, số tài khoản, nội dung chuyển khoản (nổi bật) — số tiền / số tài khoản / nội dung có nút "Sao chép" (đổi thành "Đã chép").
  - 3 bước hướng dẫn và link "Xem chi tiết đơn hàng ›", "Tiếp tục mua sắm ›".
  - Màn "Thanh toán thành công." / "Đặt hàng thành công." (dùng chung với đặt hàng COD) và "Đơn hàng đã hết hạn thanh toán." làm lại cùng kiểu: icon tròn, tiêu đề lớn, bảng tóm tắt mã đơn + số tiền, hai nút.
  - Điện thoại: một cột, các bước xếp dọc, thông tin chuyển khoản xếp nhãn trên giá trị.
- Logic không đổi (vẫn `usePaymentSession`: lấy QR, hỏi trạng thái mỗi 4 giây, đếm ngược).

### File thay đổi
- `frontend/src/features/payments/payment-page.tsx` (chỉ ghép), mới: `components/payment-qr.tsx`, `components/transfer-details.tsx`, `components/payment-expired.tsx`, `hooks/useClipboard.ts`; sửa `components/order-placed.tsx`
- `frontend/src/app/globals.css`: thêm khối `pay-*`, bỏ `.qr-box`, `.countdown`, `.success-mark` (không còn dùng), luật responsive

### Kết quả kiểm tra
- Frontend `npx tsc --noEmit`: qua. `npm run lint`: qua.
- Chụp bằng Edge headless với phiên + phản hồi `POST /payments`, `GET /payments/<mã>/status` giả lập qua CDP (không tạo đơn thật): trạng thái chờ ở 1440px và 390px (không tràn ngang), trạng thái `paid` và hết hạn ở 1440px.

### Việc còn tồn tại
- Chưa có nút đổi sang COD ngay trên trang thanh toán (backend đã hỗ trợ qua `payExistingOrder(orderId, "cod")`).

## Sửa lỗi 500 khi đặt hàng chuyển khoản: bộ kiểm tra MongoDB cũ (11/12/2026)

### Nguyên nhân
- `POST /api/payments` (VietQR) trả 500; log backend: `MongoServerError: Document failed validation` (code 121) khi `orders.create`.
- Database local `collectly-store` được tạo từ `database/db.js` bản cũ và **chưa chạy `database/use-case-migration.js`**: `$jsonSchema` của `orders.status` chỉ cho `pending, confirmed, shipping, delivered, cancelled`. Đơn chuyển khoản bắt đầu ở `awaiting_payment` nên bị từ chối (đơn COD `pending` vẫn đặt được).
- Cùng lỗi: `users.role` chỉ cho `customer, admin` → tạo tài khoản nhân viên (`staff`) cũng sẽ hỏng.

### Phần đã làm
- `collMod` trên MongoDB local (chỉ sửa validator, không đụng dữ liệu): `orders.status` = đủ 9 trạng thái như `ORDER_STATUSES` trong `orders/order-status.ts`; `users.role` = `customer, staff, admin`. Các quy tắc khác giữ nguyên.
- Không đổi code. Script trong `database/` đã đúng sẵn.

### Kết quả kiểm tra
- Đọc lại validator sau `collMod`: đúng danh sách mới. Chưa đặt thử đơn (cần tài khoản người dùng) — người dùng đặt lại để xác nhận.

### Việc còn tồn tại
- Máy khác / database khác tạo từ script cũ cần chạy `mongosh <db> database/use-case-migration.js` (máy này chưa có `mongosh`).
- Backend báo `Chưa cấu hình token ViettelPost (Cài đặt vận chuyển)` → phí ship đang dùng mức dự phòng theo vùng; nhập token ở `/admin` › Cài đặt vận chuyển để có phí thật.
- Lỗi MongoDB chưa được dịch: client chỉ thấy "Internal server error"; nên có global exception filter (đã ghi trong nợ kỹ thuật `common/filters`).

## Bỏ mục đổi trả / hoàn tiền phía khách, bỏ trang danh sách `/san-pham`, sửa trang tài khoản (11/12/2026)

### Phần đã làm
- **Bỏ mục đổi trả hàng và hoàn tiền** khỏi giao diện khách: menu tài khoản (cả menu nhanh trên header), footer (cột Đơn Hàng, Hỗ Trợ, link "Chính Sách Đổi Trả", câu "Đổi trả trong 7 ngày…"), nút "Yêu cầu đổi / trả" và hạn đổi trả trong chi tiết đơn, dòng "Đổi trả trong 7 ngày" ở hộp mua trang sản phẩm.
  - Giữ nguyên backend (`returns`, `refunds`) và trang admin: hoàn tiền vẫn được tạo khi huỷ đơn đã thanh toán. Route `/tai-khoan/doi-tra`, `/tai-khoan/hoan-tien` vẫn mở được từ link trong thông báo cũ.
- **Bỏ trang danh sách sản phẩm `/san-pham`**, chỉ dùng `/cua-hang`:
  - Xoá `app/san-pham/page.tsx`, `features/products/products-page.tsx`, `components/catalog-filter-panel.tsx`, `components/product-grid.tsx`, `hooks/useCatalog.ts`; gỡ phần không dùng trong `catalog-filters.ts` (giữ `catalogQuery` cho admin), `api.ts` (`getProductFacets`, `getBrands`), type `ProductFacets`, CSS `.catalog-layout` / `.filter-*`.
  - `next.config.ts`: `/san-pham` (đúng đường dẫn này) chuyển hướng 307 về `/cua-hang`; `/san-pham/<id>` (chi tiết) vẫn giữ; `/products` → `/san-pham` → `/cua-hang`.
  - Mọi link "tiếp tục mua sắm", footer, trang chủ (ô giới thiệu, băng chuyền), kệ mẫu `/cua-hang`, thẻ quảng bá mặc định, breadcrumb lỗi trang chi tiết → `/cua-hang`. Bỏ 3 link sắp xếp (Sản Phẩm Mới / Bán Chạy / Đánh Giá Cao) ở footer. Gợi ý ô "Liên kết" trong form admin (banner, chiến dịch, thẻ kệ) đổi sang `/cua-hang/<slug>` hoặc `/san-pham/<id>`.
  - Ô tìm kiếm header: gợi ý dẫn thẳng tới chi tiết; Enter mở sản phẩm khớp nhất; "Tìm nhanh" điền từ khoá vào ô thay vì mở trang kết quả; thêm link "Xem tất cả sản phẩm tại Cửa Hàng ›".
- **Sửa vỡ giao diện `/tai-khoan`**:
  - Tên/email dài (Gmail) làm cột menu trái phình từ 240px lên ~281px, đè lên tiêu đề nội dung → cắt bằng dấu "…" (`.account-user-text`, `min-width: 0`), hover hiện đầy đủ.
  - Ảnh đại diện lỗi (link Google hết hạn) bị ẩn để lại ô trống, icon tài khoản trên header cũng biến mất → component mới `features/users/components/user-avatar.tsx`: ảnh lỗi thì hiện chữ cái đầu (header thì hiện icon người dùng); tải ảnh với `referrerPolicy="no-referrer"` (Google hay chặn ảnh avatar khi có referrer). Dùng ở menu tài khoản, trang hồ sơ, menu nhanh header.

### File thay đổi
- Đổi trả/hoàn tiền: `frontend/src/features/users/account-layout.tsx`, `components/site-footer.tsx`, `features/orders/my-order-detail-page.tsx`, `features/products/components/purchase-box.tsx`
- Bỏ `/san-pham`: các file xoá ở trên; `frontend/next.config.ts`; `features/products/{api.ts,types.ts,catalog-filters.ts,product-detail.tsx}`, `features/products/{hooks/useProductSearch.ts,components/product-search.tsx}`; `features/{cart/cart-page.tsx,orders/my-orders-page.tsx,payments/components/order-placed.tsx,wishlist/wishlist-page.tsx}`; `features/home/{components/home-ribbon.tsx,home-tiles.ts,showcase.ts,gallery-showcase.ts}`; `features/store/{store-showcase.ts,shelf-cards.ts}`; `features/admin/{banners/components/banner-form-modal.tsx,campaigns/components/campaign-form-modal.tsx,store-shelves/components/card-editor.tsx}`
- Trang tài khoản: `features/users/components/user-avatar.tsx` (mới), `features/users/{account-layout.tsx,account-menu.tsx,profile-page.tsx}`
- `frontend/src/app/globals.css`, `docs/ARCHITECTURE.md` (mục đường dẫn trang khách)

### Kết quả kiểm tra
- Frontend `npx tsc --noEmit`: qua. `npm run lint`: qua.
- `curl`: `/san-pham` → 307 `/cua-hang`; `/san-pham?q=ip` → 307 `/cua-hang?q=ip`; `/products` → 307 `/san-pham`; `/san-pham/6b0ab1042829570a1443fc7e` → 200.
- `/tai-khoan` chụp bằng Edge headless với phiên giả lập (token giả trong localStorage, `GET /users/me` trả hồ sơ mẫu qua CDP — không đụng database), tên/email dài + link ảnh đại diện chết: trước sửa cột menu 281px đè nội dung, ảnh trống; sau sửa cột 240px, chữ cắt "…", hiện chữ cái đầu; 390px không tràn ngang.
- Không đổi backend; chưa chạy lại test backend.

### Việc còn tồn tại
- Backend vẫn giữ endpoint `GET /products/facets` (không còn trang nào dùng) và module đổi trả phía khách; có thể gỡ nếu chắc chắn không dùng nữa.
- Banner/chiến dịch đã lưu trong DB với link `/san-pham?...` vẫn chạy nhờ chuyển hướng nhưng mất từ khoá tìm kiếm; nên sửa lại link trong admin.

## Trang chi tiết sản phẩm theo phong cách trang "Mua iPhone" (11/12/2026)

### Phần đã làm
- Làm lại giao diện `/san-pham/[id]` cho cùng phong cách với trang Cửa Hàng và trang danh mục:
  - Đầu trang: breadcrumb "Cửa Hàng › danh mục", dòng danh mục màu cam, tiêu đề lớn "Mua {tên}", "Từ {giá thấp nhất}"; số sao và nút yêu thích (tròn) nằm bên phải.
  - Bố cục 2 cột: ảnh lớn bên trái trong khung xám bo 28px (dính khi cuộn; ảnh nền trắng hoà vào nền xám bằng `mix-blend-mode: multiply`), ảnh nhỏ bo 14px, viền xanh khi chọn.
  - Cột phải: tiêu đề tuỳ chọn kiểu Apple ("Màu sắc. *Chọn màu bạn thích.*", "Dung lượng. *Bạn cần bao nhiêu dung lượng?*"), chấm màu có vòng xanh khi chọn, mỗi phiên bản là một ô ngang (tên phiên bản bên trái, giá bên phải; hết hàng thì mờ).
  - Hộp mua nền xám: tên + phiên bản đang chọn, giá lớn (giá gốc gạch ngang + "Giảm X%"), chấm trạng thái còn/hết hàng, số lượng, nút "Mua ngay" và "Thêm vào giỏ hàng" rộng hết hộp, hai dòng giao hàng/đổi trả có icon.
  - Phần dưới trên nền xám: thẻ trắng "Thông tin sản phẩm." (mô tả + bảng thông số kẻ dòng) và thẻ đánh giá; sản phẩm liên quan, đã xem gần đây giữ nguyên.
- Sửa lỗi khối đánh giá: các nút lọc sao bị kéo cao theo cột điểm bên trái (thêm `align-items: start`); "Chưa có đánh giá phù hợp." trong trang chi tiết là chữ xám thay cho hộp xanh.
- Điện thoại (≤ 1000px): một cột, ảnh hết dính, thông số xếp dọc, thẻ đệm nhỏ hơn.

### File thay đổi
- `frontend/src/features/products/product-detail.tsx`, `product-display.ts` (thêm `optionPrompt`, `variantSummary`)
- `frontend/src/features/products/components/variant-picker.tsx`, `purchase-box.tsx` (thêm prop `productName`), `product-specs.tsx`
- `frontend/src/app/globals.css`: thay khối CSS "Chi tiết sản phẩm" bằng các class `pdp-*` mới (bỏ các class không còn dùng: `price-block`, `option-grid`, `option-card`, `buy-box`, `delivery-note`, `spec-table`, …; giữ `.stepper`), sửa `.reviews`, thêm luật responsive.

### Kết quả kiểm tra
- Frontend `npx tsc --noEmit`: qua. `npm run lint`: qua.
- Chụp bằng Edge headless trang `/san-pham/6b0ab1042829570a1443fc7e` ở 1440px và 390px (giả lập thiết bị): đúng bố cục, `scrollWidth` = 390 (không tràn ngang).
- Không đổi backend.

### Việc còn tồn tại
- Mô tả/thông số sản phẩm mẫu còn ngắn nên phần "Thông tin sản phẩm." trông trống; cần nhập dữ liệu thật.

## Trang danh mục giống trang "Mua iPhone": font, ảnh lỗi, thẻ "Sản phẩm mới nhất" (11/12/2026)

### Phần đã làm
- **Font**: Windows không có SF Pro nên chữ rơi về Arial (đậm, rộng hơn Apple). Đã nạp **Inter** (gần SF Pro, có bộ chữ tiếng Việt) bằng `next/font/google` trong `app/layout.tsx`. `--font-ui` giờ là: SF Pro của hệ thống (máy Apple) → Inter → Helvetica/Arial. Áp dụng cho mọi trang khách; trang admin giữ font riêng `.admin-root`.
- **Ảnh lỗi**: "iPhone Mẫu 17" có ảnh màu là link giả `https://example.com/img/ip17-black.jpg` nên hiện biểu tượng ảnh vỡ. Từ nay `components/ui/img.tsx` ẩn ảnh hỏng (giữ chỗ trống).
- **Section "Sản phẩm mới nhất."** đổi từ thẻ ảnh bìa lớn sang thẻ sản phẩm kiểu phụ kiện của Apple (ảnh, chấm màu, "Mới", tên, giá, nút ›), giống kệ "Lựa chọn cho iPhone".
  - Thẻ sản phẩm từ database có thêm biến thể `.store-card-product-recommend`, đo theo `.rf-recommcard` của Apple: ảnh 230px từ y=69, giá y=450, nút › y=444.
  - Thẻ mẫu tĩnh trang `/cua-hang` không đổi.

### File thay đổi
- Frontend:
  - `app/layout.tsx`, `app/globals.css`, `components/ui/img.tsx` (thành client component, `onError` ẩn ảnh)
  - `features/store/types.ts` (`StoreProductCard.recommend`), `features/store/shelf-cards.ts`, `features/store/components/store-card.tsx`
- Backend: `store-shelves/category-sections.ts` (`newest` dùng `cardStyle: 'product'`), `store-shelves/store-shelves.service.spec.ts`
- Docs: `docs/ARCHITECTURE.md` (font giao diện khách, kiểu thẻ từng section)

### Kết quả kiểm tra
- Edge headless 1440px, thẻ "Sản phẩm mới nhất" so với thẻ ốp lưng TechWoven của Apple:

  | Phần tử | Thẻ shop | Apple |
  | --- | --- | --- |
  | Thẻ | 313×500 | 313×500 |
  | Ảnh | y=69, 230×230 | y=69, 230×230 |
  | Chấm màu | y=318 | y=318 |
  | Giá | y=450 | y=450 |
  | Nút › | y=444 | y=444 |

- Ảnh chụp section: "Mọi phiên bản." và "Sản phẩm mới nhất." không còn ô ảnh vỡ.
- Frontend `npm run lint`, `npx tsc --noEmit` qua. Backend `npm run lint` qua, `npm test` 19 suite / 121 test qua, `npm run build` qua.

### Việc còn tồn tại
- Dữ liệu: "iPhone Mẫu 17" cần tải ảnh thật cho màu. Hiện thẻ trống chỗ ảnh.
- Kệ "Lựa chọn cho iPhone" của Apple có thẻ quảng bá đầu kệ (PHỤ KIỆN MÙA LỄ). Trang danh mục hiện không có thẻ quảng bá vì section cố định.
- Chưa có dòng trả góp "hoặc …/tháng".

## Thẻ "Mua" trang danh mục khớp số đo trang "Mua iPhone" của Apple (11/12/2026)

### Phần đã làm
- Mở trang https://www.apple.com/vn/shop/buy-iphone bằng Edge headless, đo thẻ đầu tiên của kệ "Mọi phiên bản." (heroCard cỡ 40). Lấy thêm quy tắc CSS `rf-hcard-*` của Apple.
- Thẻ cũ lệch so với Apple:

  | Điểm lệch | Thẻ cũ | Apple |
  | --- | --- | --- |
  | Kích thước | 372×520 | 400×500 |
  | Vùng ảnh | 230×230, cách tên quá xa | rộng 342, cao 265, cách tên 25px |
  | Chấm màu | cách nhau 8px | cách nhau 6px, nằm ngay dưới ảnh (cách 24px) |
  | Giá + nút Mua | lề 28/24px | lề phải 20px, lề dưới 20px |
  | Nút "Mua" | — | có viền trong suốt 1px, cao 36px |
  | Nút "Tìm hiểu sâu hơn" | không có | nút đen hiện giữa ảnh khi rê chuột |

- Đã sửa `.store-card-buy` / `.store-buy-*` và thêm `.store-buy-secondary`. Điện thoại (≤734px) theo Apple: 309×450, tên 24px, ảnh cao tối đa 236px.

### File thay đổi
- `frontend/src/features/store/components/store-card.tsx` (thêm nút "Tìm hiểu sâu hơn")
- `frontend/src/app/globals.css`

### Kết quả kiểm tra
- Đo lại bằng Edge headless ở 1440px. Kết quả trùng số đo Apple:

  | Phần tử | Vị trí / kích thước |
  | --- | --- |
  | Thẻ | 400×500 |
  | Tên | y=52 |
  | Ảnh | y=109, cao 265, rộng 342 |
  | Chấm màu | y=398 |
  | Nút Mua | x=322, y=444, 58×36 |
  | Nút "Tìm hiểu sâu hơn" | x=120, y=324, 159×43 |

- Ở 390px: thẻ 309×450, tên 24px, ảnh cao 236.
- `npx tsc --noEmit` qua, `npx eslint src/features/store` qua.

### Việc còn tồn tại
- Apple có thêm dòng trả góp "hoặc …/tháng trong 24 tháng"; shop chưa có trả góp nên không hiện.
- Font: Apple dùng SF Pro, site dùng font sẵn có nên nét chữ hơi khác dù cỡ chữ và khoảng cách đã giống.
- Ảnh trên thẻ Apple là ảnh chụp riêng cho thẻ. Thẻ của shop dùng ảnh màu đầu tiên của sản phẩm, chưa có thì dùng ảnh bìa.

## Đơn giản hoá trang danh mục: Tất cả / Mới nhất / Nổi bật (10/12/2026)

Thay cho phần "Admin quản lý section của trang Cửa Hàng và từng trang danh mục" bên dưới: người dùng thấy cách đó quá cầu kì.

### Phần đã làm
- Trang danh mục `/cua-hang/<slug>` giờ **cố định 3 section**, không cần cấu hình:

  | Section | Mục trên menu | Kiểu thẻ |
  | --- | --- | --- |
  | Mọi phiên bản. | Tất cả các phiên bản | thẻ "Mua" |
  | Sản phẩm mới nhất. | Sản phẩm mới nhất | thẻ lớn ảnh bìa |
  | Sản phẩm nổi bật. | Sản phẩm nổi bật | thẻ sản phẩm nhỏ |

  - Sản phẩm lấy từ danh mục đó và mọi danh mục con. Section không có sản phẩm thì ẩn (vd chưa có sản phẩm nổi bật).
  - Bỏ các section theo từng danh mục con và các khối mẫu "Chỉ có tại…", "Trợ giá và ưu đãi".
- **Sản phẩm nổi bật**: form sản phẩm có thêm ô tích "Sản phẩm nổi bật" (hộp Đăng sản phẩm). Danh sách sản phẩm admin hiện nhãn "★ Nổi bật".
- Màn **Kệ cửa hàng** (`/admin/store-shelves`) quay về chỉ quản lý trang `/cua-hang`:
  - bảng kệ có ↑↓ đổi thứ tự, ô Hiện/Ẩn, Sửa | Xoá;
  - form gồm tiêu đề, phụ đề, hiển thị, sản phẩm + thẻ quảng bá;
  - bỏ ô chọn trang, loại nội dung, kiểu thẻ, tuỳ chỉnh/khôi phục bố cục.
- API:
  - mới `GET /api/store-shelves/categories/:categoryId`;
  - bỏ `?category=`, `POST/DELETE /api/admin/store-shelves/layouts/:categoryId`;
  - `PATCH /api/admin/store-shelves/order` nhận `{ ids }`.
- Kệ trang danh mục do bản trước lưu (nếu có, có `categoryId`) bị bỏ qua, không hiện trên trang Cửa Hàng.

### File thay đổi
- Backend:
  - `products/`: `schemas/product.schema.ts` (`isFeatured` + index), `dto/create-product.dto.ts`, `dto/update-product.dto.ts`, `products.service.ts` (`findActiveInCategories(…, { featuredOnly })`)
  - `store-shelves/` mới: `category-sections.ts`, `category-store.service.ts`
  - `store-shelves/` xoá: `store-shelf-layout.ts`, `store-shelf-content.service.ts`
  - `store-shelves/` viết lại: `store-shelves.service.ts`, `store-shelves.controller.ts`, `store-shelves.module.ts`, `schemas/store-shelf.schema.ts`, `dto/store-shelf.dto.ts`, `store-shelves.service.spec.ts`
- Frontend:
  - `features/store/`: `types.ts`, `api.ts` (`getCategorySections`), `shelf-cards.ts`, `hooks/useCategoryStore.ts`, `hooks/useStoreShelves.ts`, `category-store-page.tsx`
  - `features/products/types.ts`
  - `features/admin/products/`: `api.ts`, `types.ts`, `product-form-model.ts`, `components/publish-box.tsx`, `components/product-form.tsx`, `components/product-row.tsx`
  - `features/admin/store-shelves/` viết lại: `api.ts`, `store-shelf-model.ts`, `admin-store-shelves.tsx`, `hooks/useStoreShelfForm.ts`, `components/shelf-form-modal.tsx`
  - `features/admin/store-shelves/` mới: `hooks/useAdminStoreShelves.ts`, `components/shelves-table.tsx`
  - `features/admin/store-shelves/` xoá: `shelf-labels.ts`, `hooks/useShelfLayout.ts`, `components/shelf-page-picker.tsx`, `components/shelf-source-fields.tsx`
  - `features/admin/shell/admin-navigation.ts` (lại "Kệ cửa hàng")
- Docs: `docs/ARCHITECTURE.md`.

### Kết quả kiểm tra
- Backend: `npm run lint` qua; `npm test` 19 suite / 121 test qua (store-shelves 13 test: `descendantIds`, 3 section, ẩn section rỗng, 404, kệ trang Cửa Hàng…); `npm run build` qua.
- Frontend: `npm run lint` qua; `npx tsc --noEmit` qua.
- API đang chạy:
  - `GET /api/store-shelves/categories/<iPhone>` trả 2 section: "Tất cả các phiên bản" và "Sản phẩm mới nhất", mỗi section gồm iPhone Mẫu 18 và iPhone Mẫu 17. Mục nổi bật ẩn vì chưa có sản phẩm tích.
  - Mac trả `[]`; id sai trả 404; `GET /api/store-shelves` trả 3 kệ; admin không token trả 401.
- Edge headless `/cua-hang/iphone`: menu có 2 mục, bấm "Sản phẩm mới nhất" thì cuộn tới section, URL giữ `/cua-hang/iphone`.

### Việc còn tồn tại
- Chưa thử trong trình duyệt ô tích "Sản phẩm nổi bật" và màn Kệ cửa hàng mới vì không có tài khoản admin.

## Trang danh mục: URL gọn, bỏ hàng danh mục con (10/12/2026)

### Phần đã làm
- Bấm mục trên menu mục ("Mới nhất", "Iphone 18"…) vẫn cuộn mượt tới section nhưng **không ghi `#anchor` lên URL** nữa. Nếu URL đang có `#…` (mở từ link cũ) thì bấm sẽ xoá đi, URL chỉ còn `/cua-hang/iphone`. Link cũ có `#…` vẫn tự cuộn tới section khi mở.
- Bỏ hàng danh mục con có ảnh (vd ô "Iphone 18") dưới tiêu đề trang danh mục. Sản phẩm của danh mục con vẫn có section riêng. Trang `/cua-hang` vẫn giữ hàng danh mục gốc.

### File thay đổi
- `features/store/components/store-section-nav.tsx`
- `features/store/category-store-page.tsx`
- `features/store/hooks/useCategoryStore.ts` (bỏ `navCategories`)
- `features/store/components/product-nav.tsx` (`StoreCategoryNav` không còn export, bỏ `activeId`)
- `app/globals.css` (bỏ `.store-nav-item-active`)

### Kết quả kiểm tra
- `npx tsc --noEmit` qua; `npx eslint src/features/store` qua.
- Edge headless: mở `/cua-hang/iphone#moi-nhat` rồi bấm "Mới nhất" → URL `http://localhost:3000/cua-hang/iphone`, mục "Mới nhất" được đánh dấu, trang không còn hàng danh mục con (`.store-nav` = 0).

## Admin quản lý section của trang Cửa Hàng và từng trang danh mục (10/12/2026)

### Phần đã làm
- Màn Marketing → **Section cửa hàng** (`/admin/store-shelves`, trước là "Kệ cửa hàng") có ô **"Trang đang quản lý"**: trang Cửa Hàng hoặc bất kỳ trang danh mục nào (thụt lề theo cây), kèm link "Xem trang ↗".
- Bảng section xếp đúng thứ tự từ trên xuống trên trang. Mỗi dòng có:
  - nút ↑ ↓ để đổi thứ tự, lưu ngay;
  - ô "Hiện/Ẩn", lưu ngay;
  - tiêu đề, phụ đề, "Menu: …" (tên mục trên thanh menu);
  - loại nội dung và tóm tắt (vd "Danh mục: Phụ kiện · tối đa 12", "3 sản phẩm · 1 thẻ quảng bá"), kiểu thẻ;
  - Sửa | Xoá.
- Trang danh mục chưa tuỳ chỉnh hiện **bố cục mặc định** dạng chỉ xem, kèm thông báo và nút **"Tuỳ chỉnh bố cục"**. Bấm nút thì bố cục mặc định được lưu thành các section thật để sửa. Thêm section trên trang chưa tuỳ chỉnh cũng tự lưu bố cục mặc định trước. Nút **"Khôi phục bố cục mặc định"** xoá mọi section của trang đó.
- Form section (modal rộng):
  - tiêu đề, phụ đề, "Tên trên menu" (chỉ trang danh mục), Hiển thị;
  - **Nội dung section**: các lựa chọn có mô tả. Trang Cửa Hàng chỉ có 2 lựa chọn đầu.

    | Lựa chọn | Nội dung |
    | --- | --- |
    | Tự chọn sản phẩm | sản phẩm + thẻ quảng bá như trước |
    | Sản phẩm của một danh mục | gồm danh mục con, vd "Phụ kiện" |
    | Tất cả sản phẩm của trang | |
    | Sản phẩm mới nhất | |
    | Mỗi danh mục con một section | tự tạo section + mục menu theo tên danh mục con |
    | Nội dung mẫu | Dịch vụ / Ưu đãi |

  - **Kiểu thẻ**: Thẻ "Mua", Thẻ lớn ảnh bìa, Thẻ sản phẩm nhỏ;
  - "Số sản phẩm tối đa" cho các nguồn tự động;
  - ô chọn sản phẩm và soạn thẻ quảng bá chỉ hiện khi "Tự chọn sản phẩm".
- Backend: bố cục mặc định chuyển từ `features/store/category-shelves.ts` (đã xoá) sang `store-shelves/store-shelf-layout.ts`. Trang khách chỉ hiện những gì backend trả về nên admin sửa là trang đổi theo. Anchor menu sinh từ "Tên trên menu" (vd `#iphone-18`).

### File thay đổi
- Backend `store-shelves/`:
  - mới: `store-shelf-layout.ts`, `store-shelf-content.service.ts`
  - sửa: `schemas/store-shelf.schema.ts` (`categoryId`, `navLabel`, `source`, `cardStyle`, `sourceCategoryId`, `templateKey`, `limit`, index), `dto/store-shelf.dto.ts` (+ `StoreShelfPageDto`, `ReorderShelvesDto`, `ShelfVisibilityDto`), `store-shelves.service.ts`, `store-shelves.controller.ts`, `store-shelves.module.ts` (import `CategoriesModule`), `store-shelf-product.ts` (`photo`), `store-shelves.service.spec.ts`
  - module khác: `products/products.service.ts` (`findActiveInCategories`)
- Route admin mới: `POST/DELETE /api/admin/store-shelves/layouts/:categoryId`, `PATCH /api/admin/store-shelves/order?category=`, `PATCH /api/admin/store-shelves/:id/visibility`. `GET /api/store-shelves` và `GET /api/admin/store-shelves` nhận `?category=`.
- Frontend `features/store/`: `types.ts`, `api.ts`, `shelf-cards.ts`, `hooks/useStoreShelves.ts`, `hooks/useCategoryStore.ts`, `category-store-page.tsx`; xoá `category-shelves.ts`.
- Frontend `features/admin/store-shelves/`:
  - mới: `shelf-labels.ts`, `hooks/useShelfLayout.ts`, `components/shelf-page-picker.tsx`, `components/shelf-sections-table.tsx`, `components/shelf-source-fields.tsx`, `components/shelf-manual-content.tsx`
  - sửa: `api.ts`, `store-shelf-model.ts`, `hooks/useStoreShelfForm.ts`, `components/shelf-form-modal.tsx`, `admin-store-shelves.tsx`
- Khác: `features/admin/shell/admin-navigation.ts`, `docs/ARCHITECTURE.md`.

### Kết quả kiểm tra
- Frontend: `npm run lint` qua, `npx tsc --noEmit` qua.
- Backend: `npm run lint` qua; `npm test` 19 suite / 121 test qua (13 test `store-shelves`); `npm run build` qua.
- `GET /api/store-shelves?category=<iPhone>` trả bố cục mặc định:

  | Section | Số sản phẩm |
  | --- | --- |
  | Mọi phiên bản. | 2 |
  | Sản phẩm mới nhất. | 2 |
  | Iphone 18. | 1 |
  | iPhone khác. | 1 |
  | Chỉ có tại Apple. | mẫu |
  | Trợ giá và ưu đãi. | mẫu |

- `/cua-hang`, `/cua-hang/iphone`, `/cua-hang/mac`, `/admin/store-shelves` trả 200.
- Edge headless: bấm "Iphone 18" trên menu thì URL thành `#iphone-18`, kệ nằm dưới thanh menu 72px, mục được đánh dấu đang xem.

### Việc còn tồn tại
- Chưa thử màn admin trong trình duyệt vì không có tài khoản admin: tuỳ chỉnh, đổi thứ tự, ẩn hiện, form mới. API admin có unit test.
- Section "Nội dung mẫu" dùng nội dung tĩnh (dịch vụ / ưu đãi). Chưa sửa được chữ, ảnh của từng ô trong admin.

## Menu mục trên trang danh mục, kiểu trang "Mua iPhone" (10/12/2026)

### Phần đã làm
- Trang `/cua-hang/<slug>` có **menu mục** (chữ, cuộn ngang) nằm dưới hàng danh mục con. Mỗi mục là link `#anchor` tới một kệ:

  | Mục trên menu | Kệ | Anchor |
  | --- | --- | --- |
  | "Tất cả các phiên bản" | "Mọi phiên bản. Hãy chọn mẫu bạn thích." | `#tat-ca-phien-ban` |
  | "Mới nhất" | "Sản phẩm mới nhất." | `#moi-nhat` |
  | Tên từng danh mục con | kệ của danh mục con | `#<slug con>` |
  | "<Tên> khác" | kệ "<Tên> khác." | `#khac` |
  | "Chỉ có tại Apple" | kệ dịch vụ | `#dich-vu` |
  | "Nhiều cách để tiết kiệm" | kệ ưu đãi | `#uu-dai` |

- Bấm mục thì cuộn mượt tới kệ (nếu người dùng bật giảm chuyển động thì nhảy thẳng) và ghi `#anchor` lên URL để chia sẻ được.
- Mở link có sẵn `#anchor` thì tự cuộn tới kệ sau khi dữ liệu tải xong. Mục đang xem được làm đậm (scrollspy bằng `IntersectionObserver`).
- Kệ mới **"Mọi phiên bản."** dùng thẻ "Mua" 372×520 giống trang Apple: nhãn MỚI, tên lớn, ảnh giữa, chấm màu, giá + nút xanh "Mua". Danh mục lá không còn kệ "Tất cả …" vì kệ này đã thay.

### File thay đổi
- Mới: `features/store/components/store-section-nav.tsx`, `features/store/hooks/useActiveSection.ts`.
- Sửa:
  - `features/store/types.ts` (`StoreBuyCard`; `StoreShelf.anchor`, `navLabel`)
  - `features/store/components/store-card.tsx` (`BuyCard`), `features/store/components/store-shelf.tsx` (`id` = anchor)
  - `features/store/category-shelves.ts`, `features/store/category-store-page.tsx`
  - `app/globals.css` (`.store-section-*`, `.store-card-buy`, `.store-buy-*`, `scroll-margin-top` của kệ, bản mobile)

### Kết quả kiểm tra thực tế
- Frontend `npm run lint` qua, `npx tsc --noEmit` qua.
- Chụp `/cua-hang/iphone`: menu 6 mục, kệ "Mọi phiên bản." với thẻ Mua.
- Kiểm tra bằng Edge headless qua DevTools Protocol:
  - Mở `#moi-nhat`: tự cuộn, kệ cách đỉnh 72px, mục "Mới nhất" đậm.
  - Bấm "Chỉ có tại Apple": URL thành `#dich-vu`, kệ cách đỉnh 72px, mục được đánh dấu đúng.
  - Lưu ý: chế độ `--screenshot` của Edge cho ảnh trắng khi trang tự cuộn. Đây là lỗi của công cụ chụp, CDP chụp bình thường.

## Trang danh mục kiểu trang Cửa Hàng + URL thân thiện SEO (10/12/2026)

### Phần đã làm
- Trang mới **`/cua-hang/<slug>`** (vd `/cua-hang/mac`, `/cua-hang/iphone`) dùng cùng bố cục trang Cửa Hàng (apple.com/vn/store):
  1. Đầu trang mùa lễ: tiêu đề là tên danh mục, câu "Cách tốt nhất để mua … bạn yêu thích.", nút Hỏi Chuyên Gia.
  2. Hàng danh mục con có ảnh. Danh mục chưa có con thì hiện các danh mục cùng cấp, tô xanh mục đang xem.
  3. Kệ "Sản phẩm mới nhất.": thẻ lớn dùng ảnh bìa.
  4. Mỗi danh mục con một kệ thẻ sản phẩm (ảnh sản phẩm, chấm màu, "Từ …đ"). Sản phẩm gắn thẳng vào danh mục cha nằm ở kệ "… khác.". Danh mục lá dùng kệ "Tất cả …".
  5. Hai kệ dịch vụ cuối trang như `/cua-hang`.
- Danh mục chưa có sản phẩm hiện "… đang được cập nhật". Slug không tồn tại hiện "Không tìm thấy danh mục".
- SEO: `generateMetadata` đặt tiêu đề "Mua <tên> — Cửa Hàng Collectly Store", thêm mô tả và `canonical` `/cua-hang/<slug>`.
  - Dự án bật Cache Components, nên trang có `DynamicMarker` (`connection()`) theo hướng dẫn của Next 16.
- Mọi link danh mục chuyển từ `/san-pham?category=<id>` sang `/cua-hang/<slug>` qua `categoryPath()`: menu đầu trang, hàng danh mục `/cua-hang`, trang `/danh-muc`, breadcrumb chi tiết sản phẩm. Trang lọc `/san-pham?category=<id>` vẫn dùng được.

### File thay đổi
- Mới:
  - `app/cua-hang/[slug]/page.tsx`
  - `features/store/category-store-page.tsx`, `features/store/category-shelves.ts`, `features/store/hooks/useCategoryStore.ts`
- Sửa:
  - `features/store/components/store-header.tsx` (prop `title`, `subheader`)
  - `features/store/components/product-nav.tsx` (`StoreCategoryNav`)
  - `features/store/shelf-cards.ts` (export `toFeatureCard`)
  - `features/categories/types.ts` (`categoryPath`), `features/categories/category-nav-links.tsx`, `features/categories/categories-page.tsx`
  - `features/products/product-detail.tsx`
  - `app/globals.css` (`.store-nav-item-active`, `.store-category-empty`)

### Kết quả kiểm tra thực tế
- Frontend `npm run lint` qua, `npx tsc --noEmit` qua.
- `/cua-hang/mac`, `/cua-hang/iphone` trả 200. `<title>` là "Mua Mac — Cửa Hàng Collectly Store", canonical `/cua-hang/mac`.
- Chụp bằng Edge headless:
  - `/cua-hang/iphone`: kệ mới nhất (2 thẻ), kệ "Iphone 18.", kệ "iPhone khác.", kệ dịch vụ.
  - `/cua-hang/mac`: chưa có sản phẩm nên hiện "Mac đang được cập nhật" và kệ dịch vụ.

### Còn tồn tại
- Mỗi danh mục tải tối đa 50 sản phẩm mới nhất (giới hạn API).
- "iPhone Mẫu 17" chưa có ảnh bìa và ảnh màu, nên thẻ còn trống ảnh.
- Hai kệ dịch vụ cuối trang vẫn là nội dung mẫu tĩnh lấy từ trang Apple.

## Thư viện ảnh kiểu WordPress trong admin (10/12/2026)

### Phần đã làm
- Trang mới **`/admin/media` "Thư viện ảnh"** (menu riêng, mọi nhân viên):
  - Hiện toàn bộ ảnh của website trên Cloudinary, mới nhất trước. Ảnh đại diện khách là dữ liệu cá nhân nên không hiện.
  - Lọc theo thư mục: Tất cả / Thư viện / Sản phẩm / Danh mục / Thương hiệu / Banner / Tải lên khác. Có nút "Tải thêm" (40 ảnh mỗi lần).
  - **Tải ảnh lên** bằng nút (chọn nhiều ảnh) hoặc **kéo thả**. Ảnh mới vào thư mục `collectly-store/library` và được chèn ngay đầu danh sách.
  - Bấm một ảnh để xem chi tiết: tên, thư mục, ngày, kích thước, dung lượng, URL. Có "Sao chép URL", "Mở ảnh gốc". Chỉ **admin** thấy nút "Xoá vĩnh viễn" (có xác nhận).
- Nút **"Chọn từ thư viện…"** mở hộp chọn ảnh, cũng tải lên được ngay trong hộp. Nút có ở các form:
  - thẻ quảng bá (kệ cửa hàng)
  - ảnh bìa sản phẩm, ảnh từng màu của sản phẩm
  - ảnh banner, logo thương hiệu
  - ảnh chiến dịch, ảnh danh mục
- Thẻ quảng bá tải ảnh từ máy vào thư mục Thư viện, không còn vào `customer-uploads`.
- Các ô chọn file thường (banner, thương hiệu, chiến dịch, danh mục) có lại kiểu nút qua `file:` của Tailwind.
- `AdminModal`:
  - thêm cỡ `wide="xl"`;
  - khi mở chồng hai hộp, phím Esc chỉ đóng hộp trên cùng.

### File thay đổi
- Backend:
  - `common/cloudinary/cloudinary.service.ts` (`searchImages`, `deleteImage`)
  - mới `media/media-library.ts`, `media/media-library.service.ts` (+ spec), `media/admin-media.controller.ts`, `media/dto/media-library.dto.ts`
  - `media/media.module.ts`
- Frontend:
  - mới `features/admin/media/` (`types.ts`, `api.ts`, `hooks/useMediaLibrary.ts`, `admin-media.tsx`, `components/media-browser.tsx`, `media-details.tsx`, `media-upload-button.tsx`, `media-picker-modal.tsx`, `library-pick-button.tsx`)
  - mới `app/admin/(protected)/media/page.tsx`
  - `admin/shell/admin-navigation.ts`, `admin/shell/admin-menu-icon.tsx`, `admin/components/admin-modal.tsx`
  - form có nút chọn từ thư viện: `store-shelves/components/card-editor.tsx`, `store-shelves/hooks/useShelfCardEditor.ts`, `products/components/cover-image-box.tsx`, `products/components/variant-image-gallery.tsx`, `banners/components/banner-image-field.tsx`, `brands/components/brand-form-modal.tsx`, `campaigns/components/campaign-form-modal.tsx`, `categories/components/category-image-fields.tsx`
  - Prettier định dạng lại vài file này, chỉ đổi cách xuống dòng.

### Kết quả kiểm tra thực tế
- Backend:

  | Lệnh | Kết quả |
  | --- | --- |
  | `npm run lint` | qua |
  | `npm test` | 19 suite / 117 test qua (thêm 6 test thư viện ảnh) |
  | `npm run build` | qua |

- Frontend: `npm run lint` (toàn bộ) qua; `npx tsc --noEmit` qua.
- `GET /api/admin/media` không token trả 401 (route đã đăng ký). Trang `/admin/media` trả 200.
- **Chưa gọi thật Cloudinary Search API:** script thử bị chặn vì cần dùng khoá trong `backend/.env`. Chưa thử giao diện bằng tài khoản admin.

### Còn tồn tại
- Search API của Cloudinary cần vài giây mới thấy ảnh vừa tải. Ảnh mới được chèn tạm trên giao diện; bấm "Làm mới" sau ít giây sẽ có đủ kích thước, dung lượng.
- Search API tính vào giới hạn Admin API của Cloudinary (gói miễn phí khoảng 500 lượt mỗi giờ).
- Xoá ảnh không kiểm tra ảnh có đang được dùng hay không, chỉ cảnh báo trong hộp xác nhận.

## Thẻ quảng bá trên kệ cửa hàng (10/12/2026)

### Phần đã làm
- Mỗi kệ ở `/admin/store-shelves` có thể có tối đa 12 **thẻ quảng bá** kiểu "PHỤ KIỆN MÙA LỄ — Gì cũng tuyệt hơn khi phối hợp.". Mỗi thẻ gồm ảnh phủ kín, nhãn nhỏ, tiêu đề, mô tả và liên kết. Các tuỳ chọn: chữ trắng, nút ↗, thẻ rộng 480px.
- Form kệ dùng một danh sách **"Nội dung kệ"** gộp sản phẩm và thẻ theo thứ tự hiển thị.
  - Đổi chỗ bằng ↑ ↓, hoặc nhập "Vị trí trên kệ" trong trình soạn thẻ.
  - Trình soạn thẻ thay chỗ ô tìm sản phẩm khi đang mở. Nó có bản xem trước tỷ lệ 4:5, và ảnh được tải lên ngay qua `POST /media/images`.
  - Nút "Lưu kệ" bị khoá khi còn thẻ đang soạn.
  - Sửa lỗi "không chọn được ảnh": preflight của Tailwind xoá kiểu của nút chọn file (`::file-selector-button`), nên ô file chỉ còn dòng chữ.
    - Đã ẩn ô file, thay bằng nút "Chọn ảnh…"/"Đổi ảnh…" và "Gỡ ảnh".
    - Bấm vào bản xem trước cũng mở hộp chọn ảnh.
- Backend lưu thẻ nhúng trong `store_shelves.cards`, mỗi thẻ có `position` là vị trí trong danh sách gộp tính từ 0.
  - Kệ hợp lệ khi có ít nhất một sản phẩm **hoặc** một thẻ.
  - Trang khách vẫn hiện kệ chỉ có thẻ.
- Trang Cửa Hàng chèn thẻ theo `position` qua `placeShelfCards`. Vị trí vượt quá số sản phẩm đang bán thì thẻ nối vào cuối.
- Giá trên thẻ sản phẩm của kệ database luôn hiện "Từ <giá thấp nhất>đ".

### File thay đổi
- Backend:
  - `store-shelves/schemas/store-shelf.schema.ts` (`StoreShelfCard`)
  - `store-shelves/dto/store-shelf.dto.ts` (`StoreShelfCardDto`, `MAX_SHELF_CARDS`; bỏ yêu cầu tối thiểu 1 sản phẩm)
  - mới `store-shelves/store-shelf-card.ts` (`normalizeShelfCards`)
  - `store-shelves/store-shelves.service.ts`
  - `store-shelves/store-shelves.service.spec.ts` (+3 test)
- Frontend:
  - `features/store/types.ts` (`ShelfPromoCard`, `placeShelfCards`)
  - `features/store/shelf-cards.ts`
  - `features/admin/store-shelves/`: `api.ts`, `store-shelf-model.ts`, `admin-store-shelves.tsx`, `hooks/useStoreShelfForm.ts`, mới `hooks/useShelfCardEditor.ts`, `components/shelf-form-modal.tsx`
  - mới `components/card-editor.tsx`, `components/shelf-content-list.tsx`, `components/product-search-panel.tsx`, `components/shelf-row.tsx`
  - xoá `components/product-picker.tsx`

### Kết quả kiểm tra thực tế
- Backend:

  | Lệnh | Kết quả |
  | --- | --- |
  | `npm run lint` | qua |
  | `npm test` | 18 suite / 111 test qua |
  | `npm run build` | qua |

- Frontend: `npx eslint` (store, admin/store-shelves) qua; `npx tsc --noEmit` qua.
- `GET /api/store-shelves` trả 200, có `cards: []` cho kệ cũ.
- Chụp `/cua-hang` bằng Edge headless: trang vẫn hiển thị đúng, giá "Từ 25.000đ".

### Còn tồn tại
- Chưa thử tạo thẻ trên giao diện admin bằng trình duyệt (không có tài khoản admin trong phiên làm việc).
- Ảnh thẻ dùng `POST /media/images`, nên lưu vào thư mục Cloudinary `customer-uploads` giống ảnh chiến dịch. Chưa có thư mục riêng cho ảnh marketing.

## Ảnh bìa riêng cho sản phẩm (10/12/2026)

### Phần đã làm
- Sản phẩm có trường mới `coverImage` (URL Cloudinary, thư mục `collectly-store/products`), tách khỏi ảnh của từng màu.
- Admin: form sản phẩm có hộp **"Ảnh bìa"** ở cột phải (chọn/đổi/xoá, nhãn "Chưa lưu"/"Cloudinary"); ảnh tải lên khi bấm Lưu như ảnh biến thể. Xoá ảnh bìa → gửi chuỗi rỗng, backend `$unset`.
- Thẻ sản phẩm trang Cửa Hàng (`/api/store-shelves`) chỉ dùng ảnh bìa (phủ kín thẻ lớn, khuyến nghị tỷ lệ 4:5, chừa 1/3 phía trên cho chữ); **không** lấy ảnh biến thể thay thế — chưa có ảnh bìa thì thẻ không có ảnh. Ô chọn sản phẩm ở "Kệ cửa hàng" báo "Chưa có ảnh bìa".
- Giá trên thẻ kệ database luôn hiện "Từ <giá thấp nhất>đ" (`shelfPrice` trong `features/store/shelf-cards.ts`), kể cả khi các phiên bản cùng giá.

### File thay đổi
- Backend: `products/schemas/product.schema.ts`, `products/dto/create-product.dto.ts`, `products/dto/update-product.dto.ts`, `products/products.service.ts`, `store-shelves/store-shelf-product.ts`, `store-shelves/store-shelves.service.spec.ts`.
- Frontend: `features/products/types.ts`, `features/admin/products/` (`api.ts`, `types.ts`, `product-form-model.ts`, `hooks/useProductForm.ts`, `components/product-form.tsx`, mới `components/cover-image-box.tsx`), `features/admin/store-shelves/store-shelf-model.ts`, `components/product-picker.tsx`.

### Kết quả kiểm tra thực tế
- Backend `npm run lint` qua, `npm run build` qua, test `store-shelves` 6/6 qua (thêm test ảnh bìa, test không lấy ảnh biến thể).
- Frontend `npm run lint` qua, `npx tsc --noEmit` qua.
- Backend đang chạy trả `image: undefined` cho 2 sản phẩm chưa có ảnh bìa (đúng). Chưa thử tải ảnh bìa bằng tài khoản admin trên trình duyệt.

### Còn tồn tại
- Sản phẩm cũ chưa có ảnh bìa → cần vào sửa từng sản phẩm để thêm.

## Sửa lỗi 500 "Internal server error" khi tạo danh mục con (10/12/2026)

### Phần đã làm
- Nguyên nhân (đọc từ `activity_logs`: `POST /api/categories` → 500 "Document failed validation"): `parentId` trong `category.schema.ts` khai báo `type: Types.ObjectId`, NestJS hiểu thành **Mixed** nên lưu chuỗi; validator `$jsonSchema` của MongoDB (`bsonType: ["objectId","null"]`) từ chối. Danh mục gốc (`null`) không bị nên chỉ tạo danh mục con mới lỗi.
- Sửa thành `type: MongooseSchema.Types.ObjectId, ref: 'Category'`. Đã rà các schema khác: không còn trường ID nào bị Mixed.

### File thay đổi
- `backend/src/categories/schemas/category.schema.ts`.

### Kết quả kiểm tra thực tế
- Tái hiện bằng schema đã build: trước khi sửa lỗi 121 `parentId ... consideredType: string`; sau khi sửa lưu được (bản ghi thử đã xoá).
- Backend `npm run build` qua, `npm run lint` qua, test `categories` 24/24 qua.

## Chọn sản phẩm hiển thị trên trang Cửa Hàng (10/12/2026)

### Phần đã làm
- Backend module mới `store-shelves` (collection `store_shelves`): mỗi kệ gồm tiêu đề, phụ đề, danh sách sản phẩm theo thứ tự, thứ tự kệ, bật/tắt.
  - `GET /api/store-shelves` (công khai): kệ đang bật, chỉ gồm sản phẩm đang bán, giữ đúng thứ tự admin chọn, bỏ kệ rỗng. Mỗi sản phẩm rút gọn thành thẻ: ảnh, giá thấp nhất/cao nhất, màu, `onSale`, `isNew` (tạo trong 30 ngày).
  - `GET/POST/PATCH/DELETE /api/admin/store-shelves` — quyền `marketing`. Tối đa 24 sản phẩm/kệ, không trùng, phải tồn tại (gọi `ProductsService`, không đụng Model của products).
- Admin: Marketing → **Kệ cửa hàng** (`/admin/store-shelves`): bảng kệ; form thêm/sửa có ô tìm sản phẩm (bấm "Thêm") và danh sách đã chọn (↑ ↓ đổi thứ tự, ✕ bỏ); sản phẩm đang ẩn có nhãn "Đang ẩn".
- Trang `/cua-hang` giữ thứ tự và kiểu các kệ mẫu; `mergeShelves` (`features/store/shelf-cards.ts`) cho kệ database thứ i **thay toàn bộ kệ mẫu thứ i** (kệ 1 → "Sản phẩm mới nhất.", kệ 2 → "Cá nhân hóa."…), kệ dư nối cuối trang, kệ mẫu chưa có dữ liệu giữ nguyên. Mỗi sản phẩm vẽ bằng **thẻ lớn 400×500 giống kệ "Sản phẩm mới nhất."**: ảnh bìa phủ kín, nhãn "MỚI"/"ĐANG GIẢM GIÁ", tên, giá "…đ"; chưa có ảnh bìa thì nền trắng. (Các bản trước: thay cả trang / lấp vào kệ có thẻ sản phẩm nhỏ — đã đổi theo yêu cầu để giống mẫu dòng 1.)

### File thay đổi
- Backend mới: `backend/src/store-shelves/` (`store-shelves.module.ts`, `store-shelves.controller.ts`, `store-shelves.service.ts`, `store-shelves.service.spec.ts`, `store-shelf-product.ts`, `dto/store-shelf.dto.ts`, `schemas/store-shelf.schema.ts`). Sửa `backend/src/app.module.ts`.
- Frontend mới: `features/store/api.ts`, `features/store/shelf-cards.ts`, `features/store/hooks/useStoreShelves.ts`, `features/store/components/store-shelves.tsx`; `features/admin/store-shelves/` (`api.ts`, `store-shelf-model.ts`, `admin-store-shelves.tsx`, `hooks/useStoreShelfForm.ts`, `hooks/useShelfProductSearch.ts`, `components/shelf-form-modal.tsx`, `components/product-picker.tsx`); `app/admin/(protected)/store-shelves/page.tsx`.
- Sửa: `features/store/types.ts`, `features/store/store-page.tsx`, `features/admin/shell/admin-navigation.ts`, `docs/ARCHITECTURE.md` (module `store-shelves`, sơ đồ phụ thuộc, feature `store`).

### Kết quả kiểm tra thực tế
- Backend: `npm run lint` qua; `npm test` 18 suite / 107 test qua (thêm 5 test của `store-shelves`); `npm run build` qua.
- Frontend: `npm run lint` qua; `npx tsc --noEmit` qua.
- Backend đang chạy: `GET /api/store-shelves` → 200 `[]`; `GET /api/admin/store-shelves` không token → 401; trang `/admin/store-shelves` → 200.
- Chưa thử tạo kệ bằng tài khoản admin thật trên trình duyệt.

### Còn tồn tại
- Thẻ lớn ảnh phủ kín (quảng cáo) và thẻ thông tin vẫn là nội dung tĩnh; chỉ thẻ sản phẩm chọn được.
- Tìm sản phẩm trong form hiện tối đa 30 kết quả đầu (API admin products chưa phân trang).

## Sửa lỗi "Vui lòng đăng nhập" khi giao diện vẫn báo đã đăng nhập (10/12/2026)

### Phần đã làm
- Nguyên nhân: token JWT chỉ sống 24 giờ (`common/auth/jwt.ts`), nhưng frontend vẫn giữ thông tin người dùng trong `localStorage` nên trang admin vẫn hiện "Xin chào…", còn mọi API trả 401 "Vui lòng đăng nhập". Đổi `JWT_SECRET` của backend cũng làm token cũ hỏng theo cách tương tự.
- `lib/api.ts`: request đã gửi token mà nhận 401 thì `clearSession()` (cả `downloadFile`).
- `lib/auth-storage.ts`: thêm `isTokenExpired(token)` (đọc `exp` trong payload, không kiểm chữ ký).
- `useAdminGuard`: token hết hạn thì xoá phiên rồi chuyển về `/admin/login`.

### File thay đổi
- `frontend/src/lib/api.ts`, `frontend/src/lib/auth-storage.ts`, `frontend/src/features/admin/shell/hooks/useAdminGuard.ts`.

### Kết quả kiểm tra thực tế
- Frontend `npm run lint`: qua. `npx tsc --noEmit`: qua. Chưa thử lại luồng hết hạn token trên trình duyệt.

### Còn tồn tại
- Chưa có refresh token: hết 24 giờ người dùng phải đăng nhập lại.

## Trang Cửa Hàng `/cua-hang` theo apple.com/vn/store — chỉ dùng local (10/12/2026)

### Phần đã làm
- Trích nội dung trang apple.com/vn/store (dữ liệu JSON của 8 kệ) và CSS gốc để lấy số đo, cỡ chữ, màu; dựng lại:
  - Đầu trang mùa lễ: nền chuyển màu mờ dần + logo hộp quà động (sprite 150 khung, keyframes như bản gốc), "Cửa Hàng" 80px bên trái, lời chào + "Bạn cần trợ giúp mua sắm? Hỏi Chuyên Gia" bên phải.
  - Hàng danh mục: lấy **danh mục gốc từ database** (`GET /categories`, `parentId` rỗng, sắp theo `order`), ảnh danh mục (chưa có/lỗi ảnh → chữ cái đầu), bấm vào → `/san-pham?category=<id>`. Đã bỏ 8 danh mục tĩnh của trang gốc và 8 ảnh của chúng.
  - 7 kệ cuộn ngang ("Sản phẩm mới nhất.", "Cá nhân hóa.", "Lựa chọn cho dịp lễ.", "Đủ lựa chọn, đủ màu.", "Phụ kiện nhà.", "Chỉ có tại Apple.", "Trợ giá và ưu đãi."), nút mũi tên tròn hiện khi rê chuột.
  - 3 loại thẻ: thẻ lớn 400×500 (thẻ `card-50` rộng 480) ảnh phủ kín, thẻ video có nút ↗ (chữ trắng khi phần trên ảnh tối — tự đo độ sáng ảnh), thẻ sản phẩm 313×500 (ảnh 230px, chấm màu ngay dưới ảnh, nhãn "Mới"/"Khắc Hình Miễn Phí", tên, giá "Từ … hoặc …/tháng trong 24 tháng", nút › góc dưới), thẻ thông tin nhỏ nền màu xếp chồng 2 thẻ/cột.
  - Tiêu đề trang, lời chào, tiêu đề kệ màu đỏ rượu `#810831` như bản gốc mùa lễ.
  - Khoảng cách các phần theo CSS gốc: tiêu đề trang cách trên 60px (mobile 113px, logo quà kéo lên 30px); hàng danh mục cách kệ đầu 100px (mobile 70px), các ô cách nhau 10px; mỗi kệ cách kệ sau 46px (mobile 28px) cộng 40px đệm dưới thẻ.
  - Responsive ≤ 734px theo số đo gốc (thẻ 309×450, chữ nhỏ hơn); tôn trọng giảm chuyển động.
- Nút/thẻ dẫn tới tìm kiếm sản phẩm Collectly (`/san-pham?q=…`); "Hỏi Chuyên Gia" mở khung chat hỗ trợ có sẵn (sự kiện `collectly-open-chat`).
- Thẻ video của trang gốc dùng ảnh tĩnh (không tải video).
- Link "Cửa Hàng" ở thanh điều hướng và chân trang trỏ về `/cua-hang`.

### File thay đổi
- Mới: `features/store/` (`types.ts`, `store-showcase.ts` — sinh từ dữ liệu trang gốc, `store-page.tsx`, `hooks/useCardScroller.ts`, `hooks/useStoreCategories.ts` (gọi `categories/api.ts`), `components/store-header.tsx`, `card-scroller.tsx`, `product-nav.tsx`, `store-shelf.tsx`, `store-card.tsx`), `app/cua-hang/page.tsx`, `lib/chat-events.ts`, 50 ảnh trong `frontend/public/apple-store/` (~11MB, gồm sprite logo 4.6MB).
- Sửa: `features/chat/hooks/useCustomerChat.ts` (nghe sự kiện mở chat), `components/site-header.tsx`, `components/site-footer.tsx`, `app/globals.css` (khối "Trang Cửa Hàng"), `docs/ARCHITECTURE.md` (feature `store`, `lib/chat-events.ts`, route `/cua-hang`).

### Kết quả kiểm tra thực tế
- Frontend `npm run lint`: qua (0 lỗi, 0 cảnh báo). `npx tsc --noEmit`: qua.
- Dev server trả `/cua-hang` HTTP 200; chụp màn hình bằng Edge headless (1440px) thấy bố cục đúng.
- Cảnh báo hydration lúc chụp do dev server còn HTML cũ của header (link `/san-pham`) — tải lại trang/khởi động lại `npm run dev` là hết.

### Còn tồn tại
- Ảnh trong `public/apple-store/` thuộc bản quyền Apple — không commit/push, như `src/images`.
- Màu chấm màu sản phẩm lấy trung bình từ ảnh chấm màu gốc nên có thể hơi khác.
- Chưa có các kệ được trang gốc tải động theo người dùng (gợi ý cá nhân hoá).

## Đường dẫn trang khách bằng tiếng Việt không dấu (10/12/2026)

### Phần đã làm
- Đổi thư mục route trong `frontend/src/app`:

| Cũ | Mới |
| --- | --- |
| `/register`, `/login`, `/forgot-password`, `/verify-email` | `/dang-ky`, `/dang-nhap`, `/quen-mat-khau`, `/xac-thuc-email` |
| `/products`, `/products/[id]`, `/categories` | `/san-pham`, `/san-pham/[id]`, `/danh-muc` |
| `/cart`, `/checkout`, `/payment/[orderId]` | `/gio-hang`, `/dat-hang`, `/thanh-toan/[orderId]` |
| `/account` | `/tai-khoan` |
| `/account/orders`, `/account/orders/[id]` | `/tai-khoan/don-hang`, `/tai-khoan/don-hang/[id]` |
| `/account/returns`, `/account/returns/new` | `/tai-khoan/doi-tra`, `/tai-khoan/doi-tra/tao-moi` |
| `/account/refunds`, `/account/wishlist` | `/tai-khoan/hoan-tien`, `/tai-khoan/yeu-thich` |
| `/account/addresses`, `/account/notifications`, `/account/password` | `/tai-khoan/dia-chi`, `/tai-khoan/thong-bao`, `/tai-khoan/doi-mat-khau` |

- Sửa mọi link/điều hướng trong frontend (header, footer, các feature; gợi ý "VD:" ở form banner/chiến dịch admin). Không đổi đường dẫn API backend (`api.ts` giữ nguyên).
- Backend: link email xác thực (`/xac-thuc-email?token=`), link thông báo/email đơn hàng, hoàn tiền, đổi trả, liên kết mặc định của chiến dịch (`/san-pham`).
- `next.config.ts`: `LEGACY_ROUTES` chuyển hướng (307) đường dẫn cũ, kể cả trang con và query, sang đường dẫn mới — thông báo cũ trong DB, email đã gửi, banner trỏ `/products…` vẫn mở được. Trang `/users` (chuyển hướng cũ) thay bằng mục `/users → /tai-khoan`.
- Trang quản trị giữ nguyên `/admin/...`.
- `docs/ARCHITECTURE.md`: thêm quy ước đường dẫn tiếng Việt không dấu.

### Kết quả kiểm tra thực tế
- Frontend `npm run lint`, `npx tsc --noEmit`: qua.
- Backend `npm run lint`, `npm test` (17 suite / 102 test), `npm run build`: qua.
- Chưa mở trình duyệt để thử từng trang.

### Còn tồn tại
- Dev server khoá thư mục nên route được chép sang tên mới rồi xoá thư mục cũ (không dùng `git mv`); git sẽ thấy là xoá + thêm file.
- Cần khởi động lại `npm run dev` để Next nhận `redirects()` mới trong `next.config.ts`.

## Chỉnh vị trí chữ ô trang chủ và băng chuyền có ảnh nền (10/12/2026)

### Phần đã làm
- Ô "Quà nhận là yêu.": khối chữ nằm trong ô chữ nhật trống ở giữa nửa dưới ảnh ghép (rộng ≈ 1,2 × chiều cao ô), chỉ còn nút "Mua sắm quà tặng" như trang gốc.
- Ô iPad: trên máy tính (≥ 1069px) khối chữ nằm bên phải ảnh, căn giữa dọc; màn hẹp hơn giữ chữ ở trên.
  Thêm `HomeTile.copyPosition` (`inset` | `side`); `learnHref` thành tuỳ chọn.
- Băng chuyền cuối trang: thay "Bán chạy" (ảnh sản phẩm hỏng/không có nên slide trống) bằng 9 slide có ảnh nền phủ kín lấy từ apple.com/vn (`src/images/gallery-*.jpg`, bản `-small` dọc cho điện thoại), nút "Xem ngay" + "Thể loại • mô tả" ở góc dưới trái, chữ slide bên cạnh mờ đi.
  Vòng lặp liền mạch: băng dựng [bản sao slide cuối, …, bản sao slide đầu] nên ngay khi vào trang đã có slide trước hé bên trái và slide sau hé bên phải; bấm slide bên cạnh để trượt tới. Slide rộng `min(1250px, 66.5vw)`, cách 12px. Bỏ tiêu đề "Bán chạy tại Collectly.".
- Phân trang băng chuyền theo trang gốc: bỏ nền viên thuốc; chấm 8px xám, chấm đang chọn dài 28px màu đậm; tối đa 7 chấm, dải chấm trượt theo slide đang xem và chấm ở mép thu nhỏ khi phía đó còn slide; nút tạm dừng/phát tròn 24px nằm sát mép phải.
- Thanh điều hướng: thay logo "C Collectly" bằng logo Apple (SVG 14×44 như trang gốc, màu chữ nav, đậm lên khi rê chuột) trong `components/site-header.tsx`; bỏ class `.nav-logo-mark`. Logo là nhãn hiệu Apple — chỉ dùng local.

### File thay đổi
- Mới: `features/home/gallery-showcase.ts`, `features/home/components/home-gallery.tsx`, 18 ảnh `frontend/src/images/gallery-*.jpg`.
- Sửa: `features/home/types.ts` (`copyPosition`, `GallerySlide`), `showcase.ts`, `components/home-tile.tsx`, `hooks/useGallery.ts` (vòng lặp), `home-page.tsx`, `app/globals.css`, `docs/ARCHITECTURE.md` (ghi chú trang chủ không còn dùng dữ liệu `products`).
- Xoá: `features/home/components/bestseller-gallery.tsx`.

### Kết quả kiểm tra thực tế
- Frontend `npm run lint`: qua. `npx tsc --noEmit`: qua. Không chạy `next build` (dev server đang chạy). Chưa tự mở trình duyệt để so trực quan.

### Còn tồn tại
- Ảnh `gallery-*` cũng thuộc bản quyền Apple — không commit/push, như các ảnh khác trong `src/images`.
- Trang chủ không còn khối sản phẩm bán chạy; sản phẩm xem ở /products.

## Ảnh nền trang chủ lấy từ apple.com/vn — chỉ dùng local (10/12/2026)

Theo yêu cầu (dự án chỉ chạy local để học), đã tải ảnh nền các section của trang chủ apple.com/vn vào `frontend/src/images` và gắn vào trang chủ.
**Ảnh thuộc bản quyền Apple: không đẩy thư mục này lên GitHub / không triển khai công khai.** Muốn đưa lên mạng thì thay bằng banner của Collectly ở /admin/banners.

### Phần đã làm
- 20 ảnh: 3 ô lớn (`hero-iphone`, `hero-holiday`, `hero-ipad`, có bản `-small` cho điện thoại và `-tall` cho màn hình cao) và 6 ô lưới (`promo-airpods-pro-3`, `promo-apple-watch`, `promo-macbook-proled`, `promo-macbook-m6`, `promo-ipad-mini`, `promo-apple-tv`, mỗi ảnh có bản `-small`). File `hero_iphone_family…largetall_2x.jpg` có sẵn được đổi tên thành `hero-iphone-tall.jpg`.
- `features/home/showcase.ts`: danh sách ô trưng bày (tiêu đề, phụ đề, sáng/tối, ảnh) theo đúng thứ tự trang gốc; nút dẫn tới tìm kiếm sản phẩm Collectly tương ứng. Dùng khi admin chưa tạo banner; có banner thì banner được ưu tiên.
- Căn ảnh như trang gốc: ảnh neo đáy, cao bằng ô, căn giữa ngang; chiều cao ô 580px (màn hình cao 692px), máy tính bảng 570/650px (lưới 490px), điện thoại 500px; `<picture>` chọn ảnh điện thoại / ảnh cao theo media query.
- Bỏ phần dự phòng bằng ảnh sản phẩm (`productToTile`) vì đã có ô trưng bày.

### Kết quả kiểm tra thực tế
- Frontend `npm run lint`: qua. `npx tsc --noEmit`: qua. `npx next build`: qua.
- Chưa mở trình duyệt so sánh trực quan với trang gốc.

## Trang chủ theo bố cục trang chủ hãng công nghệ (10/12/2026)

Yêu cầu: làm trang chủ giống trang chủ apple.com/vn. Đã làm **giống bố cục và phong cách**; không sao chép logo, hình ảnh, nội dung quảng cáo hay tên sản phẩm của Apple (tài sản có bản quyền/nhãn hiệu). Mọi nội dung lấy từ dữ liệu Collectly.

### Phần đã làm
- Dải thông báo mỏng đầu trang → các ô giới thiệu tràn ngang xếp chồng (cao 692px, tiêu đề 56px, phụ đề 28px, hai nút bo tròn "Tìm hiểu thêm" viền xanh / "Mua" nền xanh #0071e3, nền xen kẽ trắng – xám #f5f5f7 – đen) → lưới 2 cột (ô 580px, cách 12px) → băng chuyền "Bán chạy" (slide giữa nổi bật, hai bên hé lộ, chấm chọn dạng viên thuốc, nút tạm dừng/phát, tôn trọng giảm chuyển động).
- Dữ liệu: ô tràn ngang = banner vị trí `hero`, lưới = banner `promo` (admin quản lý ở /admin/banners, hỗ trợ ảnh riêng cho điện thoại và màu chữ sáng/tối). Chưa có banner thì tự dùng sản phẩm mới nhất (ảnh sản phẩm đặt dưới chữ).
- Thanh điều hướng cao 44px; chân trang theo bố cục chú thích → danh mục 5 cột → dòng "xem thêm" → dòng bản quyền + liên kết pháp lý + quốc gia. Responsive 3 mức (≥1069px, 735–1068px, ≤734px).
- Bỏ khỏi trang chủ: tiêu đề "Cửa Hàng", dải danh mục, các kệ sản phẩm, khối lợi ích, "đã xem gần đây" (các kệ vẫn ở trang chi tiết sản phẩm).

### File thay đổi
- Mới: `features/home/home-page.tsx`, `home-tiles.ts`, `hooks/useHomeTiles.ts`, `hooks/useGallery.ts`, `components/home-tile.tsx`, `components/home-ribbon.tsx`, `components/bestseller-gallery.tsx`.
- Sửa: `app/page.tsx` (chỉ render `HomePage`), `features/home/types.ts` (`HomeTile`), `components/site-footer.tsx`, `app/globals.css` (thay khối CSS trang chủ và chân trang cũ, nav 44px), `docs/ARCHITECTURE.md` (ghi chú trang chủ).
- Xoá (không còn dùng): `features/home/banner-carousel.tsx`, `promo-grid.tsx`, `store-hero.tsx`, `benefits.tsx`, `hooks/useBanners.ts`, `features/categories/category-strip.tsx`, `features/products/product-shelf-section.tsx`.

### Kết quả kiểm tra thực tế
- Frontend `npx tsc --noEmit`: qua. `npm run lint`: qua.
- Chưa mở trang trên trình duyệt để so sánh trực quan; chưa chạy `next build`.

### Việc còn tồn tại
- Tạo vài banner `hero` (ảnh ngang ~2400×1400, nên có ảnh điện thoại ~1080×1350) và số chẵn banner `promo` để trang chủ đẹp nhất; ảnh sản phẩm dùng tạm nên là ảnh nền trong/trắng.

## Triển khai đủ 41 use case + giao diện mới (09/12/2026)

Giao diện khách theo phong cách cửa hàng trực tuyến tối giản (nền trắng/xám nhạt, chữ lớn, bo góc, class ngữ nghĩa trong `globals.css`, thương hiệu Collectly — không dùng logo/nội dung của bên thứ ba). Trang quản trị theo phong cách WordPress admin (Tailwind, bộ UI kit trong `features/admin/components`).

### Phần đã làm

**Backend (NestJS)** — module mới: `brands`, `catalog`, `inventory`, `media`, `cart`, `wishlist`, `coupons`, `refunds`, `returns`, `reviews`, `notifications`, `chat`, `banners`, `campaigns`, `reports`, `audit`; hạ tầng `common/` thêm `mail`, `realtime` (SSE), `export` (CSV), `query`, `security`; phân quyền nhân viên `@StaffAccess(permission)`.
`orders` chia theo use case (đặt đơn, thanh toán của đơn, huỷ, xử lý/vận đơn, theo dõi, đối soát, hết hạn, admin). Tồn kho được trừ khi đặt và hoàn khi huỷ/hết hạn/trả hàng (update có điều kiện, có nhật ký kho).
Đợt này tách thêm `orders/order-payment.service.ts` (khỏi `orders.service.ts`, 341 → 249 dòng) và `chat/chat-message-input.ts` (`chat.service.ts` 302 → 294 dòng) để đúng ngưỡng 300 dòng.

**Frontend khách hàng** — trang chủ (banner trình chiếu, danh mục, kệ sản phẩm, đã xem gần đây), danh sách sản phẩm có bộ lọc/sắp xếp/gợi ý tìm kiếm, chi tiết sản phẩm (ảnh theo màu, chọn biến thể, thông số, đánh giá), giỏ hàng + mã giảm giá, yêu thích, checkout 3 bước, trang thanh toán QR, tài khoản (hồ sơ, sổ địa chỉ, đơn hàng + timeline + huỷ, đổi/trả, hoàn tiền, thông báo, đổi mật khẩu), đăng ký/xác thực email/đăng nhập Google, chuông thông báo và khung chat realtime.

**Frontend quản trị** — 20 màn: Tổng quan, Đơn hàng (lọc, chi tiết, xác nhận/huỷ, tạo/huỷ/in vận đơn, tạo hàng loạt), Đổi/trả, Giao dịch SePay (gán giao dịch lạc), Hoàn tiền, Sản phẩm (thêm thương hiệu, thông số, khối lượng/kích thước, giá gốc), Danh mục (danh mục cha/con), Thương hiệu, Tồn kho, Đánh giá, Mã giảm giá (+ thống kê), Banner, Gửi thông báo, Miễn phí vận chuyển, Cấu hình ViettelPost, Chat hỗ trợ, Khách hàng, Nhân viên & phân quyền, Báo cáo (xuất CSV), Nhật ký hoạt động. Menu và route tự ẩn/khoá theo quyền của nhân viên.

### File thay đổi (tóm tắt)

- Backend: toàn bộ `backend/src/**` theo bảng module ở `docs/ARCHITECTURE.md` mục 2.2; biến môi trường mới trong `backend/.env.example` (giá trị rỗng).
- Database: `database/use-case-migration.js` — **chạy một lần** trong mongosh trước khi chạy backend mới (mở rộng validator `users`/`orders`, chuyển trạng thái đơn cũ, tạo index collection mới).
- Frontend: `frontend/src/features/**` (feature mới `cart`, `chat`, `notifications`, `orders`, `refunds`, `returns`, `reviews`, `wishlist`; viết lại `products`, `payments`, `auth`, `users`, `home`, `categories`, `admin`), `frontend/src/lib/*` (thêm `use-api-query`, `use-session`, `realtime`, `message-list`), `frontend/src/app/**` (route mới cho khách và admin), `frontend/src/app/globals.css`.
- Đã xoá: `features/admin/api.ts` (tách thành `api.ts` từng màn), `features/admin/accounts` + route `/admin/accounts` (thay bằng `/admin/customers`, `/admin/staff`), các component cũ của products/payments/auth/categories/home.
- Tài liệu: `docs/ARCHITECTURE.md` (bảng module/collection, sơ đồ phụ thuộc, `@StaffAccess`, realtime SSE, cấu trúc `features/admin` với `api.ts` từng màn, ngoại lệ import hằng số nhãn/hàm thuần từ `types.ts` của feature sở hữu dữ liệu, nợ kỹ thuật mới).

### Kết quả kiểm tra thực tế (09/12/2026)

| Lệnh | Kết quả |
| ---- | ------- |
| Backend `npm run lint` | Qua, 0 lỗi |
| Backend `npm test` | 17 suite / 102 test qua |
| Backend `npm run build` | Qua |
| Frontend `npm run lint` | Qua, 0 lỗi |
| Frontend `npx tsc --noEmit` | Qua (đã xoá `.next/types` cũ còn trỏ tới route `/admin/accounts` đã bỏ; Next sẽ sinh lại) |

Chưa làm trong đợt này: chưa chạy `next build`, chưa chạy ứng dụng với MongoDB/ViettelPost/SePay/SMTP thật và chưa kiểm thử giao diện trên trình duyệt — các luồng mới mới được kiểm bằng type-check, lint và unit test backend.

### Việc còn tồn tại

- Chạy `database/use-case-migration.js` trên database hiện có rồi kiểm thử end-to-end (đặt hàng → webhook SePay → vận đơn → giao hàng → đổi/trả → hoàn tiền) với dịch vụ thật.
- Điền các biến môi trường mới (SMTP, `GOOGLE_CLIENT_ID`/`NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `SETTINGS_ENCRYPTION_KEY`, `VIETTELPOST_WEBHOOK_TOKEN`, `CHAT_OPEN_HOUR`/`CHAT_CLOSE_HOUR`, `LOW_STOCK_THRESHOLD`…).
- Thay thế đã chọn vì không được thêm thư viện: realtime bằng SSE (không Socket.io), báo cáo xuất CSV (không `.xlsx`), mật khẩu băm `scrypt`, không dùng transaction Mongo, job nền trong bộ nhớ — chi tiết ở `docs/ARCHITECTURE.md` mục 5.
- Mục "Danh sách API", "Các trang giao diện" và "Cây thư mục" phía dưới file này là bản cũ, chưa liệt kê đủ endpoint/trang mới; nguồn chính xác là code và `docs/ARCHITECTURE.md`.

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

## Cập nhật 16/12/2026: bổ sung chức năng còn thiếu

**Đã làm**

- Khách rút yêu cầu đổi/trả (trạng thái `cancelled`, khi cửa hàng chưa nhận hàng): `PATCH /api/returns/me/:id/cancel`.
- Mua lại đơn hàng, đưa sản phẩm vào giỏ theo giá và tồn kho hiện tại: `POST /api/orders/me/:id/reorder`.
- Hóa đơn bán hàng xem/in/lưu PDF khi đơn đã thanh toán: `/tai-khoan/don-hang/[id]/hoa-don`, `/admin/orders/invoice?id=`. Không phải hóa đơn điện tử theo quy định thuế.
- Đối soát COD: `/admin/cod`, API `GET/POST /api/admin/cod`, `DELETE /api/admin/cod/:id`; trường mới `orders.codRemittance`.
- Trang chính sách `/chinh-sach/{mua-hang,van-chuyen,doi-tra,bao-mat}`, link ở chân trang.
- Trang xem và xoá sản phẩm đã xem gần đây: `/tai-khoan/da-xem`.

- Trang quản trị bỏ giới hạn chiều rộng nội dung.
- Bấm vào đơn hàng mở trang chi tiết đầy đủ `/admin/orders/detail?id=` (thay panel trượt); các link từ chat, hoàn tiền, đổi trả, khách hàng và thông báo trỏ về trang này.

- Vận đơn ViettelPost tự lấy khối lượng và kích thước gói hàng từ sản phẩm (`orders/order-parcel.ts`), áp dụng cả khi tạo hàng loạt; chỉ cần sửa tay khi đóng gói khác thực tế.

- Menu **Đơn hàng → Hóa đơn** (`/admin/orders/invoices`): các đơn đã thanh toán, không bị huỷ (`GET /api/admin/orders?invoiceable=true`).

- Hóa đơn làm theo bố cục "Hóa đơn bán hàng": người bán, người mua, bảng hàng, số tiền bằng chữ, chữ ký hai bên. Thông tin người bán admin sửa ở **Tài khoản → Thông tin người bán** (`/admin/seller`), lưu trong collection `store_profiles`.
- Tên hiển thị của cửa hàng đổi từ "Collectly Store" thành "Apple" (web, email, chat). Định danh nội bộ (`collectly-token`, thư mục Cloudinary, tên repo) giữ nguyên. Chỉ dùng để học: "Apple" là nhãn hiệu của Apple Inc.

- Menu **Thanh toán → Cấu hình SePay** (`/admin/sepay`, chỉ admin): ngân hàng, số tài khoản, khoá webhook (mã hoá trong `payment_settings`). Bỏ trống thì dùng giá trị trong biến môi trường.

- Hóa đơn được **phát hành và lưu** (collection `invoices`, module `invoices`): số liên tục, nội dung chụp tại thời điểm phát hành, gửi email cho khách, huỷ kèm lý do rồi phát hành lại. Admin: **Đơn hàng → Hóa đơn** (tab đã phát hành / chờ phát hành). Khách chỉ xem được bản đã phát hành. Thay cho bộ lọc `invoiceable` ở trên.

**File chính**: `backend/src/{returns,orders}/`, `frontend/src/features/{admin/cod,policies,orders,returns,products}/`, `frontend/src/components/invoice-sheet.tsx`, `frontend/src/app/globals.css`, `docs/ARCHITECTURE.md`.

**Kiểm tra**: backend `npm test` (125 test qua), `npm run build` qua, ESLint qua; frontend `npm run lint` qua; `npx tsc --noEmit` và `npm run build` còn lỗi có sẵn ở `features/admin/store-shelves/admin-store-shelves.tsx:25` (build qua khi vá tạm dòng này). Chưa chạy thử trên trình duyệt và database thật.

**Còn tồn tại**

- Flash Sale hẹn giờ; luồng admin duyệt yêu cầu huỷ đơn (hiện khách huỷ là huỷ ngay).
- Đối soát COD so với tổng đơn; bảng kê đã trừ cước sẽ hiện lệch.
- Nội dung trang chính sách cần chủ cửa hàng rà soát; hóa đơn chưa có địa chỉ, mã số thuế của cửa hàng.

## Cập nhật 19/12/2026: thanh toán, hóa đơn, báo cáo, đổi trạng thái

**Đã làm**
- Trang `/thanh-toan/[orderId]`: trạng thái "đã thanh toán" gắn theo mã đơn, không còn dính sang đơn mới khi mua lại (`usePaymentSession`).
- Chuyển khoản đủ tiền: đơn tự xác nhận (`OrderReconciliationService.autoConfirm`), thông báo web + email "Thanh toán thành công" cho khách, rồi tự phát hành và gửi hóa đơn qua email (`InvoicesService.issueAndSendForOrder`).
- COD: job `InvoiceAutoService` (mỗi phút) phát hành + gửi hóa đơn cho đơn đã thu tiền khi giao hàng (chỉ xét đơn thu tiền trong 2 ngày gần nhất, bỏ qua đơn đã có hóa đơn kể cả đã huỷ).
- Bước địa chỉ ở trang đặt hàng: thêm "Sửa địa chỉ này" (`/tai-khoan/dia-chi?edit=<id>&next=…`).
- Admin tự đổi trạng thái đơn: `PATCH /api/admin/orders/:id/status` (theo bảng chuyển trạng thái, gọi đúng use case xác nhận/huỷ/giao/hoàn) + ô chọn "Đổi trạng thái…" ở chi tiết đơn.
- Báo cáo: `GET /api/admin/reports/preview` + hộp xem trước trước khi tải Excel (CSV) hoặc in / lưu PDF (hộp thoại in của trình duyệt, không thêm thư viện).
- Email xác thực: đăng ký/gửi lại báo rõ khi SMTP không gửi được (`emailSent`, 503) thay vì im lặng.
- Rà phân quyền: mọi route `admin/*` đều có `StaffAccess`; không phát hiện route thiếu guard.

- Báo cáo doanh thu theo mẫu in A4 (mẫu BC-DT-01): `GET /api/admin/reports/revenue` (`reports/revenue-report.service.ts`, `OrderAnalyticsService.revenueBreakdown`) + mẫu HTML `admin/reports/revenue-report-html.ts` dùng chung cho xem trước (iframe) và in / lưu PDF. Gồm: đầu trang cửa hàng, chỉ tiêu tổng hợp + so kỳ trước, theo phương thức thanh toán, theo ngày (có dòng tổng), top 10 sản phẩm, khối chữ ký. Các loại báo cáo khác vẫn xem trước dạng bảng.
- Xuất Excel là file `.xlsx` thật (`common/export/xlsx.ts`, tự đóng gói zip, không thêm thư viện); báo cáo doanh thu xuất đúng bố cục bản PDF (`reports/revenue-report-sheet.ts`), loại khác xuất bảng có độ rộng cột + tiêu đề đậm. `GET /admin/reports/export?format=csv` vẫn xuất CSV.

- Đăng nhập Facebook: `POST /api/auth/facebook` (`auth/facebook-identity.client.ts` kiểm tra token qua Graph API `debug_token` + `/me`, cần `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`; frontend `NEXT_PUBLIC_FACEBOOK_APP_ID`). Google dùng chung `loginWithVerifiedEmail`; cả hai nút luôn hiện, chưa cấu hình thì báo "chưa cấu hình".

**Kiểm tra**: backend `npm run lint`, `npm test` (24 suite, 133 test), `npm run build` đạt. Frontend `npm run lint` đạt; `npx tsc --noEmit` còn 1 lỗi có sẵn ở `admin-store-shelves.tsx:25` (không thuộc đợt này).

**Còn tồn tại**: chưa kiểm thử thật với SMTP/SePay/ngrok; email xác thực chỉ gửi được khi `SMTP_*` trong `backend/.env` đúng; chưa có spec riêng cho `autoConfirm`, `changeStatus`, `InvoiceAutoService`; "PDF" là in từ trình duyệt, "Excel" là CSV.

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

## Cập nhật 19/12/2026: sắp xếp lại menu admin

**Đã làm**
- Sidebar admin ghim cố định (sticky), tự cuộn riêng nếu menu dài; rộng 208px.
- Menu sắp lại theo mức dùng: Tổng quan → Đơn hàng → Sản phẩm → Khách hàng & hỗ trợ (Khách hàng, Chat, Đánh giá) → Marketing (gồm Miễn phí vận chuyển) → Tài chính → Báo cáo → Thư viện ảnh → Cài đặt (SePay, ViettelPost, thông tin người bán, nhân viên & phân quyền, nhật ký; chỉ admin).
- Bỏ mục menu "Thêm sản phẩm" (đã có nút "Thêm sản phẩm mới" ở đầu danh sách).
- Mục menu sáng đúng ở cả trang con (chi tiết đơn, sửa sản phẩm) nhờ `activeHref` (khớp href dài nhất).
- Huy hiệu số: "Tất cả đơn hàng" = đơn `pending` + `confirmed`; "Chat hỗ trợ" = số cuộc chat có tin chưa đọc. Nhóm đang thu gọn hiện tổng huy hiệu. Tải lại khi đổi trang và khi có sự kiện realtime; chỉ gọi API nếu nhân viên có quyền tương ứng.

**File thay đổi**
- Backend: `orders/admin-orders.service.ts` (`countActionable`), `orders/admin-orders.controller.ts` (`GET admin/orders/actionable-count`), `chat/chat.service.ts` (`countUnreadForStaff`), `chat/chat.controller.ts` (`GET admin/chat/conversations/unread-count`).
- Frontend: `features/admin/shell/` — `admin-navigation.ts`, `admin-sidebar.tsx`, `admin-mobile-nav.tsx`, `admin-menu-icon.tsx` (icon `settings`), `admin-badge-count.tsx` (mới), `api.ts` (mới), `hooks/useNavBadges.ts` (mới); `features/admin/admin-shell.tsx`.

**Kiểm tra**: backend lint/build đạt, 152 test đạt; frontend lint đạt, `tsc` chỉ còn lỗi cũ ở `admin-store-shelves.tsx(25,35)`. Chưa xem thử trên trình duyệt; hai endpoint đếm chưa có spec riêng (chỉ là `countDocuments`).

**Còn tồn đọng**: chưa có chế độ thu gọn sidebar thành cột icon; huy hiệu đơn chưa cập nhật tức thì khi nhân viên xử lý đơn ngay trên cùng trang (cập nhật khi đổi trang hoặc có sự kiện realtime).

## Cập nhật 19/12/2026: rà soát UX (bước 1)

**Đã làm** (rà soát qua code, chưa xem trên trình duyệt)
- Thay toàn bộ `window.confirm`/`alert` đang dùng bằng hộp thoại thống nhất: `features/admin/hooks/useConfirm.tsx` (admin, dùng `AdminModal`) và `components/ui/use-confirm.tsx` (khách, dùng `Modal`). Dùng: `if (!(await confirm({...}))) return;` rồi render `{dialog}`. Áp dụng cho xoá banner/thương hiệu/danh mục/kệ/chương trình ship/ảnh, gửi chiến dịch, xoá ghi nhận COD, huỷ yêu cầu đổi trả, xoá địa chỉ.
- Xoá biến thể cuối cùng: nút "Xóa" bị vô hiệu hoá kèm gợi ý thay vì `alert`.
- Hộp thoại (khách + admin) khoá cuộn trang nền khi mở.
- Form địa chỉ: thêm `autoComplete` (name/tel/street-address) và Enter trong ô nhập = Lưu.
- Sửa lỗi TS cũ ở `admin-store-shelves.tsx` (`shelf._id` có thể undefined).

**Kiểm tra**: frontend `npm run lint` đạt, `npx tsc --noEmit` sạch.

**Còn tồn đọng**: `features/admin/store-shelves/hooks/useAdminStoreShelves.ts` không còn nơi nào dùng (code chết, còn một `window.confirm`); chưa kiểm tra giao diện thật trên mobile/trình duyệt.

## Cập nhật 19/12/2026: rà soát UX admin (bước 2)

**Đã làm**: thông báo thành công của `useAdminAction` tự tắt sau 6 giây (lỗi giữ nguyên); `AdminTable` mờ đi + `aria-busy` khi đang tải lại dữ liệu cũ; `AdminToolbar` thêm nút "Xoá tìm kiếm".
**Kiểm tra**: frontend lint + `tsc --noEmit` sạch.
**Còn tồn đọng**: bộ lọc/trang của danh sách admin chưa lưu trên URL (tải lại hoặc Back là mất); thông báo hiện ở đầu trang, không nổi (toast) nên có thể khuất khi cuộn; tiêu đề bảng chưa sticky.

## Cập nhật 19/12/2026: thao tác hàng loạt cho đơn hàng + sửa bộ lọc admin

**Đã làm**
- Backend: `POST /admin/orders/bulk/confirm` và `POST /admin/orders/bulk/cancel` (kèm `reason`), tối đa 50 đơn, đơn lỗi không chặn đơn khác, trả kết quả từng đơn. Service mới `orders/order-bulk.service.ts` (+ spec), gọi lại `confirm`/`cancel` của `OrderFulfillmentService` nên giữ nguyên luật chuyển trạng thái.
- Frontend: thanh thao tác hàng loạt ở `/admin/orders` thêm "Xác nhận đơn" (có hộp xác nhận) và "Huỷ đơn" (chọn/nhập lý do), bên cạnh "Tạo vận đơn hàng loạt", "In vận đơn". Thông báo dạng "Đã xác nhận 3/5 đơn. Lỗi: …".
- Không làm "xoá hàng loạt" cho đơn: đơn gắn với hóa đơn, giao dịch, hoàn tiền nên chỉ huỷ, không xoá.
- Sửa lỗi bố cục: ô lọc (select/date) ở đơn hàng, giao dịch, nhật ký hoạt động, nhật ký kho bị kéo full-width xếp dọc vì `w-auto` thua `w-full`; đổi thành `!w-auto`.

**Kiểm tra**: backend lint/build đạt, 154 test đạt; frontend lint + `tsc --noEmit` sạch. Chưa thử với dữ liệu thật.
**Còn tồn đọng**: thao tác hàng loạt cho các màn khác (sản phẩm, đánh giá, khách hàng, mã giảm giá…) chưa làm; lựa chọn đơn chưa giữ khi chuyển trang.

## Cập nhật 19/12/2026: đổi trạng thái ngay trên danh sách đơn

**Đã làm**: cột "Trạng thái" ở `/admin/orders` là ô chọn (`orders/components/order-status-select.tsx`) liệt kê các trạng thái kế tiếp hợp lệ (`ADMIN_STATUS_TARGETS`; ẩn "Đã xác nhận" với đơn chuyển khoản chưa thanh toán). Chọn "Huỷ" → hỏi lý do (bắt buộc); chọn "Chờ lấy hàng" từ "Đã xác nhận" → mở form tạo vận đơn; còn lại → hộp xác nhận rồi gọi `PATCH /admin/orders/:id/status` (backend vẫn kiểm luật chuyển và chạy các bước đi kèm). Trạng thái cuối (đã giao/đã huỷ/đã hoàn/chờ thanh toán) chỉ hiện nhãn. `AdminBadge` xuất thêm `badgeToneClassName`.
**Kiểm tra**: frontend lint + `tsc --noEmit` sạch; chưa thử trên trình duyệt.

## Cập nhật 19/12/2026: đi tắt tới "Đã giao"

**Đã làm**: admin đổi trạng thái đơn được nhảy thẳng tới "Đã giao" từ Chờ xác nhận / Đã xác nhận / Chờ lấy hàng / Đang giao. Backend: `forwardSteps()` (`order-status.ts`, có spec) + `OrderFulfillmentService.advance()` đi lần lượt qua từng bước (xác nhận → chờ lấy hàng → đang giao → đã giao), mỗi bước chạy đúng tác dụng phụ như khi bấm riêng (thông báo, COD tự ghi đã thu tiền + đã thanh toán khi giao). `canTransition` giữ nguyên (đường đi tắt chỉ qua `PATCH /admin/orders/:id/status`). Frontend: `ADMIN_STATUS_TARGETS` mở rộng, `adminStatusTargets()` chặn đi tắt với đơn chuyển khoản chưa thanh toán; hộp xác nhận liệt kê các bước sẽ đi qua.
**Lưu ý**: đi tắt không tạo vận đơn ViettelPost; lỗi giữa chừng thì dừng, các bước đã xong được giữ.
**Kiểm tra**: backend lint/build đạt, 155 test đạt; frontend lint + `tsc` sạch.

## Cập nhật 19/12/2026: bổ sung chức năng bán hàng còn thiếu

**Phạm vi** (theo danh sách rà soát): làm mục 1, 2, 4, 6, 7, 9, 10, 11, 12, 14. Không làm theo yêu cầu: 3 (ghi chú nội bộ trên đơn/khách), 5 (bảo hành, IMEI/Serial), 8 (sửa trang chính sách), 13 (giá khuyến mãi có hẹn giờ — **giữ nguyên mã giảm giá hiện có**, không xoá). Các mục "nâng cao, làm sau" chưa làm.

**Đã làm**
- **(1) Tạo đơn thủ công** `/admin/orders/new`: tìm khách có sẵn hoặc khách lẻ, tìm phiên bản theo tên/SKU, kênh bán (điện thoại, Zalo, Facebook, tại cửa hàng…), giao tận nơi hoặc **nhận tại cửa hàng** (không phí ship, không vận đơn; "Khách đã nhận hàng" = giao xong, COD tự ghi đã thu). Báo giá trực tiếp khi nhập. Danh sách đơn có lọc theo kênh, nhãn kênh + "Nhận tại cửa hàng".
- **(2) Sửa đơn khi chưa "Đang giao"** (Chờ thanh toán / Chờ xác nhận / Đã xác nhận / Chờ lấy hàng):
  - Khách: "Sửa thông tin nhận hàng" ở chi tiết đơn (người nhận, SĐT, địa chỉ, ghi chú), xem trước phí ship + tổng mới; đơn đã thanh toán mà địa chỉ mới có phí cao hơn thì báo liên hệ cửa hàng.
  - Nhân viên: `/admin/orders/edit?id=` — thêm/bớt/đổi số lượng sản phẩm, giảm giá, phí ship, đổi giao tận nơi ↔ nhận tại cửa hàng, lý do sửa.
  - Trừ/hoàn kho phần chênh lệch; đơn "Chờ lấy hàng" đã có vận đơn → **tự huỷ vận đơn ViettelPost** để tạo lại; đơn đã trả tiền mà tổng giảm → tạo khoản hoàn `adjustment`; ghi lịch sử đơn, báo khách/nhân viên. Từ "Đang giao" trở đi không sửa được.
- **(4) Nhập hàng, nhà cung cấp, giá vốn, lãi gộp**: menu mới **Kho hàng** (Tồn kho, Nhập hàng, Nhà cung cấp). Phiếu nhập cộng kho + cập nhật giá vốn bình quân gia quyền; sửa giá vốn tay ở Tồn kho (cột giá vốn + % lãi). Đơn lưu giá vốn từng dòng lúc bán; dashboard có ô **Lãi gộp** (biên lãi, số dòng hàng chưa có giá vốn). Giá vốn bị bỏ khỏi dữ liệu đơn trả cho khách và cho nhân viên chỉ có quyền đơn hàng.
- **(6) Sản phẩm số lượng lớn** `/admin/products`: phân trang phía server, tab Tất cả / Đang bán / Đang ẩn / Hết hàng / Sắp hết (kèm số lượng), lọc danh mục (chọn danh mục cha = gồm danh mục con), thương hiệu, nổi bật, sắp xếp (mới nhất, giá, tồn kho ít nhất, bán chạy…), tìm theo tên **hoặc SKU**; chọn nhiều → Mở bán / Ẩn / Gắn–bỏ nổi bật / Đổi danh mục / Đổi giá % / Xoá (sản phẩm đã có đơn chuyển sang ẩn); Nhân bản (bản sao ẩn, tồn kho 0, SKU `-COPY`, mở form sửa ngay); **Xuất / Nhập Excel** (.xlsx, cập nhật Giá bán, Giá gốc, Tồn kho, Giá vốn theo SKU; tồn kho/giá vốn cần quyền Tồn kho; báo lỗi theo dòng).
- **(7) Hoàn tiền thủ công / một phần** ở chi tiết đơn (quyền Thanh toán): xem đã thu / đã hoàn / còn hoàn được, tạo khoản hoàn (≥ 1.000đ, lý do, tài khoản nhận). Danh sách hoàn tiền thêm nguồn "Hoàn tiền thủ công", "Điều chỉnh đơn hàng" và người tạo.
- **(9) Cài đặt chung** `/admin/settings` (chỉ admin): ngưỡng sắp hết hàng, bật/tắt cảnh báo, số phút giữ đơn chờ chuyển khoản, bắt buộc xác thực 2 lớp. Không cho bật 2 lớp khi backend chưa có `SMTP_*`.
- **(10) Cảnh báo sắp hết hàng**: khi tồn kho một phiên bản vừa xuống tới ngưỡng (hoặc hết), nhân viên nhận thông báo, bấm mở Tồn kho đã lọc sẵn SKU.
- **(11) Nhân viên**: sửa tên / email đăng nhập / SĐT + quyền trong một hộp thoại; **đặt lại mật khẩu** (tự tạo mật khẩu tạm hiện một lần + nút sao chép, hoặc tự nhập; mở luôn khoá đăng nhập sai). **Xác thực 2 lớp qua email** cho admin/nhân viên: sau mật khẩu (hoặc Google/Facebook) nhập mã 6 số, hiệu lực 10 phút, gửi lại sau 60 giây, sai 5 lần phải đăng nhập lại; có ở cả `/admin/login` và `/dang-nhap`.
- **(12) Xuất Excel**: khách hàng (theo tab + từ khoá đang lọc: liên hệ, địa chỉ mặc định, số đơn, tổng chi tiêu) và sản phẩm (mỗi dòng một phiên bản).
- **(14) Thuế GTGT trên hóa đơn**: Thông tin người bán chọn thuế suất (không ghi / 0 / 5 / 8 / 10%); hóa đơn in "Tiền trước thuế", "Thuế GTGT (x%)" (giá đã gồm thuế).

**API mới**: `GET/PUT /admin/settings`; `PUT /admin/inventory/cost`; `GET/POST /admin/suppliers`, `PUT /admin/suppliers/:id`, `PATCH /admin/suppliers/:id/status`; `GET/POST /admin/stock-receipts`, `GET /admin/stock-receipts/:id`; `GET /admin/orders/manual/customers`, `GET /admin/orders/manual/products`, `POST /admin/orders/manual/quote`, `POST /admin/orders/manual`; `POST /admin/orders/:id/edit/preview`, `PATCH /admin/orders/:id/edit`; `POST /orders/me/:id/edit/preview`, `PATCH /orders/me/:id`; `GET/POST /admin/orders/:id/refunds`; `GET /admin/products/page`, `POST /admin/products/bulk`, `POST /admin/products/:id/duplicate`; `POST /admin/catalog/products/bulk-delete`, `GET /admin/catalog/products/export`, `POST /admin/catalog/products/import`; `PATCH /admin/users/:id/staff`, `POST /admin/users/:id/reset-password`; `GET /admin/customer-export`; `POST /auth/login/verify-code`, `POST /auth/login/resend-code` (`POST /auth/login`, `/auth/google`, `/auth/facebook` có thể trả `{ twoFactorRequired, challengeId, email, expiresInSeconds }` thay cho phiên).

**Dữ liệu mới**: collection `store_settings`, `inventory_costs`, `suppliers`, `stock_receipts`, `login_challenges`; `orders` thêm `items[].costPrice`, `channel`, `deliveryMethod`, `createdBy`; `refunds.source` thêm `manual`, `adjustment` + `createdBy`; `store_profiles.vatRate`; `inventory_logs.reference`.

**File chính**
- Backend: module mới `settings/`, `purchasing/`; `auth/` (`staff-two-factor.service.ts`, `two-factor.ts`, `schemas/login-challenge.schema.ts`, `dto/two-factor.dto.ts`); `inventory/` (`inventory-cost.service.ts`, `cost.ts`, cảnh báo sắp hết trong `inventory.service.ts`); `orders/` (`order-manual.service.ts`, `manual-order.ts`, `order-edit-planner.service.ts`, `order-edit.ts`, `order-editing.service.ts`, `order-refunds.service.ts`, `order-money.ts`, `order-costs.ts`, `admin-order-refunds.controller.ts`, nhận tại cửa hàng trong `order-fulfillment.service.ts`); `products/` (`product-admin.service.ts`, `product-bulk.ts`, `dto/admin-product.dto.ts`); `catalog/` (`catalog-transfer.service.ts`, `product-sheet.ts`, xoá hàng loạt); `users/admin-users.*`; `reports/customer-export.*`, lãi gộp trong `reports.service.ts`; `store-profile/`, `invoices/invoice-content.ts` (VAT); `common/export/xlsx-reader.ts`. Service nghiệp vụ mới có `*.spec.ts`, trừ `SuppliersService` (CRUD) và `InventoryCostService` (phép tính giá vốn đã tách ra `inventory/cost.ts` có spec).
- Frontend: `features/admin/settings/`, `features/admin/purchasing/` (+ trang `/admin/suppliers`, `/admin/stock-receipts`, `/new`, `/detail`); `features/admin/orders/` (tạo đơn `admin-manual-order.tsx`, sửa đơn `admin-order-edit.tsx`, `order-form-model.ts`, `order-edit-model.ts`, `manual-order-model.ts`, hoàn tiền `order-refunds-box.tsx`/`order-refund-modal.tsx`, nhận tại cửa hàng) + trang `/admin/orders/new`, `/admin/orders/edit`; `features/admin/products/` (`product-list-screen.tsx`, `product-bulk-bar.tsx`, `product-import.tsx`, `hooks/useProductList.ts`; bỏ `delete-confirm-modal.tsx`); `features/admin/inventory/` (giá vốn); `features/admin/users/` (`hooks/useStaffForm.ts`, `reset-password-modal.tsx`, xuất Excel khách); `features/admin/components/variant-search-box.tsx` + `hooks/useVariantSearch.ts`; menu `shell/admin-navigation.ts` (nhóm Kho hàng, Cài đặt chung); `features/auth/` (`useTwoFactorStep`, `two-factor-form.tsx`, `admin-two-factor-form.tsx`); `features/orders/` (`edit-delivery-model.ts`, `hooks/useEditDelivery.ts`, `components/edit-delivery-modal.tsx`); `components/invoice-sheet.tsx` (VAT); `lib/use-debounced-value.ts` (chuyển từ admin hooks).
- Tài liệu: `docs/ARCHITECTURE.md` (module `settings`, `purchasing`, collection mới, sơ đồ phụ thuộc, use case đơn hàng, nợ kỹ thuật JWT).

**Kiểm tra thực tế**: backend `npm run lint` đạt, `npm test` **51 suite / 236 test đạt**, `npm run build` đạt. Frontend `npm run lint` đạt, `npx tsc --noEmit` sạch. Các file frontend mới/sửa trong đợt này đã chạy Prettier (cấu hình `frontend/.prettierrc`). **Chưa** chạy thử trên trình duyệt, chưa thử với MongoDB/SMTP/ViettelPost thật.

**Còn tồn tại / lưu ý**
- **Hóa đơn điện tử**: chưa tích hợp nhà cung cấp HĐĐT (VNPT, Viettel, MISA…); hóa đơn vẫn là hóa đơn bán hàng nội bộ, chỉ thêm dòng thuế GTGT.
- **SMTP** vẫn cấu hình trong `backend/.env` (không đưa lên Cài đặt chung để không lưu mật khẩu email trong DB). Nếu đang bật xác thực 2 lớp mà SMTP hỏng thì không ai đăng nhập được: sửa `SMTP_*` rồi khởi động lại backend, hoặc tắt bằng `db.store_settings.updateOne({ key: "default" }, { $set: { staffTwoFactor: false } })` (có hiệu lực sau tối đa 30 giây). Tài khoản quản trị không có email thì bỏ qua bước mã (backend ghi cảnh báo).
- Đặt lại mật khẩu / đổi email nhân viên **không đăng xuất phiên đang mở** (JWT); muốn chặn ngay thì khoá tài khoản (đã ghi vào nợ kỹ thuật).
- Sửa đơn đã có hóa đơn phát hành: hóa đơn cũ **không tự phát hành lại** — huỷ và phát hành lại ở Đơn hàng → Hóa đơn (trang chi tiết đơn có nhắc).
- Nhập Excel chỉ cập nhật SKU đã có (giá, giá gốc, tồn kho, giá vốn), không tạo sản phẩm mới; tối đa 2.000 dòng, 5MB.
- Lãi gộp chỉ đúng với dòng hàng có giá vốn (đơn cũ trước đợt này không có giá vốn → dashboard báo số dòng thiếu).
- Danh sách sản phẩm tải danh mục/thương hiệu một lần khi mở trang (thêm danh mục ở tab khác cần tải lại trang).
- Chưa có spec cho các hook/màn hình frontend (dự án chưa có bộ test frontend).

## Cập nhật 19/12/2026: trang so sánh kiểu Apple, hiệu ứng hover admin, ô chọn tệp trang khách

**Đã làm**
- **Trang `/so-sanh`** viết lại theo bố cục trang "So sánh iPhone" của Apple: tiêu đề lớn + nút "Mua sắm" + "Giúp bạn lựa chọn. Chat với chuyên gia ›" (mở khung chat qua `requestOpenChat`); 3 cột, mỗi cột có **dropdown chọn sản phẩm** (50 sản phẩm mới nhất, không cho chọn trùng), ảnh lớn, chấm màu, tên, giá "Từ …", nút **Mua** + liên kết "Tìm hiểu thêm ›"; **thanh tên + giá dính** dưới thanh điều hướng khi cuộn qua bảng thông số (chỉ hiện khi đã cuộn qua phần chọn); thông số chia nhóm "Tổng quan" (giá, thương hiệu, màu, dung lượng, đánh giá) và "Thông số kỹ thuật" (gộp theo tên thông số), nhãn nhỏ rồi giá trị theo cột; điện thoại hiện 2 cột. Vẫn nhận `?san-pham=<id>` từ nút "So sánh" ở thẻ sản phẩm / trang chi tiết.
- **Admin: hover/con trỏ rõ ràng**. Nguyên nhân gốc: Tailwind v4 không đổi con trỏ thành bàn tay trên `<button>`, và màu hover cũ gần như không khác màu thường. Sửa: (1) `globals.css` thêm quy tắc chung trong `.admin-root` (layer base): mọi nút/liên kết/ô chọn hiện con trỏ bàn tay, nút chưa có hover riêng tối nhẹ khi rê chuột/nhấn, viền focus khi dùng bàn phím; (2) `form-styles.ts`: nút phụ/nguy hiểm đổi nền + chữ + viền khi hover, liên kết thao tác dưới dòng ("Xác nhận đã hoàn", "Sửa", "Xoá"…) hiện nền xanh/đỏ nhạt + gạch chân; (3) `StatusTabs` (tab đang chọn có nền xám, tab khác hiện nền khi hover), `Pagination`, nút "Xoá tìm kiếm", dòng bảng đổi nền khi rê chuột.
- **Trang khách: ô chọn ảnh/video** ở form đổi/trả: component dùng chung `components/ui/file-field.tsx` — nút viền xanh "Chọn ảnh"/"Chọn video" (hover đậm lên, focus bàn phím), hiện tên + dung lượng tệp đã chọn, nút "Xoá", đánh dấu bắt buộc. `.button-secondary:hover` của trang khách cũng đậm hơn.

**File thay đổi**
- Frontend: `features/products/product-compare-page.tsx`, `compare-model.ts` (logic thuần), `components/compare-column.tsx`, `components/compare-specs.tsx`, `hooks/useProductCompare.ts`, `hooks/useCompareStickyBar.ts`; `components/ui/file-field.tsx`; `features/returns/return-request-page.tsx`, `hooks/useReturnForm.ts` (trả thêm `evidence`); `features/admin/components/form-styles.ts`, `status-tabs.tsx`, `pagination.tsx`, `admin-toolbar.tsx`, `admin-table.tsx`; `app/globals.css` (khối `.cmp-*`, `.file-field*`, `.visually-hidden`, quy tắc tương tác `.admin-root`; bỏ khối `.compare-*` cũ). Đã bỏ `useCompareSearch` (ô tìm kiếm trong cột).
- Tài liệu: `docs/ARCHITECTURE.md` (ghi component `file-field`).

**Kiểm tra thực tế**: frontend `npx tsc --noEmit` sạch, `npm run lint` đạt; các file mới/sửa đã chạy Prettier. Backend không đổi. **Chưa** mở trình duyệt để so với trang thật của Apple.

**Còn tồn tại / lưu ý**
- "Giống 100%" chưa đạt được: không lấy được mã nguồn hiển thị (màu, font, khoảng cách, hiệu ứng) của trang Apple, chỉ có cấu trúc nội dung, nên kích thước/khoảng cách là ước lượng theo phong cách Apple. Dữ liệu cũng khác: thông số sản phẩm của cửa hàng là danh sách phẳng (tên – giá trị), chưa có nhóm riêng (Màn hình, Camera…) nên gom vào một nhóm "Thông số kỹ thuật"; chưa có biểu tượng cho từng nhóm, chưa có xem AR.
- Dropdown chỉ liệt kê 50 sản phẩm mới nhất (giới hạn API); sản phẩm ngoài danh sách vẫn mở được qua `?san-pham=`.
- Hiệu ứng hover admin áp dụng chung bằng CSS; nút nào đã tự khai báo `hover:` giữ nguyên. Chưa rà từng màn hình bằng mắt.
- Các ô `<input type="file">` ở trang admin đã có kiểu `file:` riêng từ trước, không đổi.

## Cập nhật 19/12/2026: bỏ đổi sản phẩm, liên kết luôn nhìn là biết bấm được

**Đã làm**
- **Bỏ chức năng "Đổi sản phẩm"** (đổi hàng) ở yêu cầu trả hàng: form khách không còn ô chọn hình thức, luôn gửi `type: "refund"`; backend `CreateReturnDto` chỉ nhận `refund` (gửi `exchange` bị từ chối "Chỉ hỗ trợ trả hàng hoàn tiền"). Chữ "đổi/trả" đổi thành "trả hàng" ở trang khách (menu Tài khoản: "Trả hàng"), trang admin (menu "Trả hàng / hoàn tiền", phân quyền, tiêu đề, thông báo). Yêu cầu loại `exchange` đã có trong database vẫn hiển thị và xử lý được (giữ `enum` trong schema, nhãn "Đổi sản phẩm").
- **Liên kết/nút nhìn là biết bấm được, không cần rê chuột**: (1) liên kết chữ trong admin (xanh/đỏ, không nền, không viền: "Xác nhận đã hoàn", "Sửa", "Xoá", mã đơn, tab lọc, "Xoá tìm kiếm"…) luôn **gạch chân** — quy tắc chung `.admin-root` trong `globals.css` + class trong `form-styles.ts`/`StatusTabs`; (2) nút phân trang viền + chữ xanh (xám khi vô hiệu); (3) `.text-link` của trang khách luôn gạch chân. Hiệu ứng hover (nền nhạt, đậm hơn) vẫn giữ nhưng chỉ là phần thêm.

**File thay đổi**: backend `returns/dto/return.dto.ts`, `return-submission.service.ts`, `returns.service.ts`, `schemas/return-request.schema.ts` (chữ + bỏ `exchange` khỏi DTO); frontend `features/returns/*` (form, hook, types, trang danh sách), `features/admin/returns/*`, `features/users/account-layout.tsx`, `features/admin/shell/admin-permissions.ts`, `features/admin/components/{form-styles,status-tabs,pagination,admin-toolbar}`, `app/globals.css`.

**Kiểm tra thực tế**: backend `npm run lint` đạt, `npm test` 53 suite / 242 test đạt, `npm run build` đạt; frontend `npx tsc --noEmit` sạch, `npm run lint` đạt. **Chưa** xem trên trình duyệt.

**Còn tồn tại / lưu ý**
- Khách vẫn chưa có đường dẫn vào form trả hàng từ chi tiết đơn / menu cũ (chỉ có menu "Trả hàng" xem danh sách) — chưa thêm nút "Yêu cầu trả hàng" ở chi tiết đơn đã giao.
- Luồng xử lý `exchange` cũ trong `returns.service.ts` được giữ để không làm hỏng dữ liệu cũ; có thể xoá hẳn khi chắc chắn database không còn bản ghi loại này.
- Gạch chân áp dụng theo class (`text-[#2271b1]`/`text-[#d63638]` không nền, không viền); liên kết dùng màu khác trong admin chưa được áp dụng.

## Cập nhật 19/12/2026: sửa lỗi Next.js "Could not validate that a segment has instant navigation"

**Nguyên nhân**: các trang bọc toàn bộ nội dung trong `<Suspense fallback={null}>`, mà nội dung dùng `useSearchParams()` (treo khi dựng trước) → static shell của trang rỗng → Next.js 16 (Cache Components) báo segment "bị bỏ khỏi render" (ví dụ `/admin/refunds`).
**Đã làm**: thêm `features/admin/components/admin-page-loading.tsx` (chữ "Đang tải…") làm fallback cho 11 trang admin (`cod`, `inventory`, `orders`, `orders/detail|edit|invoice|invoices`, `refunds`, `seller`, `sepay`, `stock-receipts/detail`) và `admin/login`; `/so-sanh` dùng `LoadingMessage`. Cùng một lỗi nên sửa luôn các trang cùng kiểu thay vì chỉ `/admin/refunds`. Không dùng `export const instant = false` vì chỉ tắt kiểm tra chứ không sửa nguyên nhân.
**Kiểm tra thực tế**: frontend `npx tsc --noEmit` sạch, `npm run lint` đạt. **Chưa** mở `next dev` để xác nhận overlay hết báo lỗi.
**Còn tồn tại**: `app/layout.tsx` còn 2 chỗ `fallback={null}` (phần header/chat chung) — chưa thấy báo lỗi nên giữ nguyên.

## Cập nhật 19/12/2026: bỏ gạch chân (chuẩn WordPress) + huy hiệu số đỏ cho toàn bộ menu admin

**Đính chính**: mục "liên kết luôn gạch chân" ở cập nhật ngay trước **đã bỏ** theo góp ý (không đúng kiểu WordPress). Liên kết admin trở lại chuẩn WordPress: chữ xanh, rê chuột đậm màu + gạch chân, con trỏ bàn tay; `.text-link` trang khách trả về kiểu cũ; bỏ quy tắc gạch chân trong `globals.css`. Phần còn giữ: con trỏ bàn tay + hiệu ứng hover/focus chung của `.admin-root`, nút phân trang viền xanh.

**Huy hiệu số đỏ ở menu** (trước chỉ có "Tất cả đơn hàng" và "Chat hỗ trợ"), rà từng mục menu:
| Mục menu | Số hiển thị | Quyền |
| --- | --- | --- |
| Tất cả đơn hàng | đơn chờ xác nhận + đã xác nhận chưa lên vận đơn | orders |
| Trả hàng / hoàn tiền | yêu cầu trả hàng chờ duyệt | returns |
| Tồn kho | phiên bản ≤ ngưỡng sắp hết (cùng số với bộ lọc "sắp hết") | inventory |
| Chat hỗ trợ | cuộc chat còn tin chưa đọc | chat |
| Đánh giá | đánh giá đang hiển thị chưa phản hồi | reviews |
| Giao dịch SePay | giao dịch tiền vào chưa khớp đơn | payments |
| Hoàn tiền | khoản hoàn đang chờ chuyển | payments |
| Đối soát COD | đơn COD đã giao chưa ghi nhận tiền ViettelPost chuyển về | payments |
Dòng nhóm khi thu gọn hiện tổng số của các mục con. Không gắn huy hiệu cho: Hóa đơn (tự phát hành), Danh mục/Thương hiệu/Sản phẩm, Nhập hàng, Nhà cung cấp, Khách hàng, Marketing, Báo cáo, Thư viện ảnh, Cài đặt — không có hàng đợi việc rõ ràng.

**Kỹ thuật**: module backend mới `nav-badges` — một request `GET /admin/nav-badges` thay cho 2 request cũ (đã bỏ `GET /admin/orders/actionable-count` và `GET /admin/chat/conversations/unread-count`); server chỉ đếm mục mà tài khoản có quyền, một mục lỗi chỉ về 0 chứ không làm mất mục khác. Method đếm mới nằm ở module sở hữu dữ liệu: `ReturnsService.countPending`, `RefundsService.countPending`, `ReviewsService.countUnreplied`, `InventoryService.countLowStock` (+ `ProductStockService.countLowStock`), `PaymentTransactionsService.countUnmatched`, `CodReconciliationService.countPending`; `ReturnsModule`, `ReviewsModule`, `ChatModule` thêm `exports`, `OrdersModule` export thêm `AdminOrdersService`, `CodReconciliationService`. Frontend: `shell/api.ts` (`getNavBadges`), `useNavBadges` (1 query, tải lại khi đổi trang và khi có thông báo/chat realtime), `admin-navigation.ts` (khoá `AdminBadgeKey` mở rộng).

**Kiểm tra thực tế**: backend `npm run lint` đạt, `npm test` 54 suite / 246 test đạt (spec mới `nav-badges.service.spec.ts`: admin đủ số, nhân viên chỉ mục có quyền, tài khoản không tồn tại, một mục lỗi), `npm run build` đạt; frontend `npx tsc --noEmit` sạch, `npm run lint` đạt. **Chưa** chạy backend với MongoDB thật để kiểm tra khởi tạo module (DI) và số liệu, chưa xem trên trình duyệt.

**Còn tồn tại / lưu ý**
- Mỗi lần đổi trang admin gọi 1 request đếm gồm tối đa 8 truy vấn đếm (đã gộp, chưa có cache); nếu dữ liệu lớn có thể cache ngắn hạn phía server.
- "Đối soát COD" và "Đánh giá" có thể có số lớn kéo dài nếu cửa hàng không xử lý đều — nếu thấy gây nhiễu có thể bỏ huy hiệu hai mục này trong `admin-navigation.ts`.

## Cập nhật 19/12/2026: mã QR khi hoàn tiền cho khách

**Đã làm**: ở **Tài chính → Hoàn tiền → "Xác nhận đã hoàn"**, nếu khách đã cung cấp tài khoản nhận tiền thì hộp thoại hiện **mã VietQR điền sẵn** ngân hàng, số tài khoản, số tiền hoàn và nội dung chuyển khoản `HOAN <mã đơn>` (ví dụ `HOAN DHGGSRPI92`); nhân viên quét bằng app ngân hàng, kiểm tra rồi chuyển, không phải gõ tay. Có nút "Sao chép nội dung". Sau khi chuyển vẫn nhập **mã giao dịch ngân hàng** để xác nhận (bằng chứng). Nếu QR không tạo được (tên ngân hàng không nhận diện) thì hiện cảnh báo và hướng dẫn chuyển tay kèm nội dung cần ghi; khoản chưa có tài khoản nhận vẫn báo "liên hệ khách".
Ô "Ngân hàng" (khách nhập khi huỷ đơn/trả hàng và nhân viên nhập khi tạo hoàn tiền thủ công) có **gợi ý tên ngân hàng viết tắt** (`lib/bank-names.ts`) để QR nhận diện đúng; vẫn gõ tên khác được.

**Kỹ thuật**: `backend/src/refunds/refund-qr.ts` (hàm thuần `buildRefundQrUrl`, `refundTransferContent`, có `refund-qr.spec.ts`) dùng cùng dịch vụ `qr.sepay.vn` với QR thanh toán đơn; `RefundsService.list` gắn `transferContent` + `qrUrl` cho khoản đang chờ (`pending`). Frontend: `admin/payments/components/refund-qr-box.tsx`, `complete-refund-modal.tsx`, `features/refunds/types.ts`.

**Kiểm tra thực tế**: backend `npm run lint` đạt, `npm test` 55 suite / 251 test đạt, `npm run build` đạt; frontend `npx tsc --noEmit` sạch, `npm run lint` đạt. **Chưa** quét thử QR bằng app ngân hàng thật và chưa xem trên trình duyệt.

**Còn tồn tại / lưu ý**
- QR phụ thuộc dịch vụ ngoài `qr.sepay.vn` và cần tên ngân hàng nhận diện được; dữ liệu cũ khách gõ tự do (ví dụ tên sai chính tả) sẽ không ra QR, phải chuyển tay.
- Hệ thống **chưa tự biết** tiền đã chuyển: vẫn phải nhập mã giao dịch và bấm "Đã chuyển tiền". Có thể làm tiếp: khi SePay báo giao dịch tiền **ra** có nội dung `HOAN <mã đơn>` thì tự đánh dấu khoản hoàn đã hoàn tất (cần xác nhận SePay có gửi webhook tiền ra cho tài khoản của cửa hàng).

## Trang thanh toán `/thanh-toan/[orderId]`: báo rõ cho khách khi đã thanh toán

**Nguyên nhân tìm được** (backend đã tạo thông báo web + email khi nhận tiền; lỗi nằm ở trang khách):
- Tải lại trang sau khi đã trả: `POST /payments` từ chối cấp QR ("Đơn hàng không còn chờ thanh toán") → khách chỉ thấy lỗi đỏ, không thấy "thanh toán thành công".
- Chuyển thiếu: trang QR im lặng (trạng thái `partial` không tồn tại), tải lại thì bị chặn vì đơn bị đánh dấu đối soát tay.
- Trang chỉ chờ polling 4 giây, không phản ứng với thông báo realtime.

**Đã làm**
- Backend `OrderPaymentService.getPaymentStatus` trả thêm `received`, `total` và trạng thái mới `partial` (đã nhận một phần). `preparePayment` vẫn cấp lại QR (số tiền còn thiếu) cho đơn chuyển thiếu dù đang đối soát tay.
- Frontend `usePaymentSession`: kiểm tra ngay khi có sự kiện realtime `notification`; khi `partial` tải lại QR đúng số còn thiếu; nếu bị từ chối cấp QR thì đọc đơn (`getMyOrder`) và hiện màn "Thanh toán thành công" khi đơn đã trả. `payment-page.tsx` hiện banner vàng "Đã nhận …, còn thiếu …". CSS `.pay-notice` trong `globals.css`.

**File**: `backend/src/orders/order-payment.service.ts` (+ `order-payment.service.spec.ts` mới, 4 test), `frontend/src/features/payments/{api.ts,types.ts,payment-page.tsx,hooks/usePaymentSession.ts}`, `frontend/src/app/globals.css`.

**Kiểm tra thực tế**: backend lint ✓, `npm test` 56 suites / 255 tests ✓, build ✓; frontend `tsc --noEmit` ✓, lint ✓. Chưa chạy trên trình duyệt với giao dịch SePay thật.

**Còn tồn đọng**: chuông thông báo cập nhật qua SSE nên cần đăng nhập đúng tài khoản; email xác nhận chỉ gửi khi cấu hình SMTP. Trang khách chưa có toast toàn cục khi nhận thông báo mới.

## Nội dung chuyển khoản hoàn tiền đổi sang `<mã đơn> HOAN`

Theo yêu cầu: nội dung QR hoàn tiền bắt đầu bằng mã đơn như lúc khách thanh toán (vd `DH4DGNYXLR HOAN`, trước đây `HOAN DH4DGNYXLR`), hậu tố `HOAN` để phân biệt tiền hoàn với tiền thanh toán khi lọc sao kê theo mã đơn. Webhook SePay chỉ xử lý giao dịch tiền **vào** (`transferType === 'in'`) nên nội dung này không bị khớp nhầm thành thanh toán. Đổi trong `backend/src/refunds/refund-qr.ts` (+ spec), `complete-refund-modal.tsx`. Ghi chú "tự khớp `HOAN <mã đơn>`" ở mục trước nay là `<mã đơn> HOAN`.

## Làm rõ UI hoàn tiền (nút "Hoàn thêm tiền", gợi ý mã giao dịch)

- Hộp "Hoàn tiền" ở chi tiết đơn: khi đơn đã có khoản hoàn mà vẫn còn "Còn hoàn được" > 0, nút đổi nhãn thành "Hoàn thêm tiền" kèm chú thích (nút dành cho khoản hoàn khác, không phải khoản đã hoàn). Nút chỉ ẩn khi hết số có thể hoàn.
- Cửa sổ "Xác nhận đã hoàn tiền": ô mã giao dịch có placeholder + chú thích "chuyển xong mới có mã, lấy trong app ngân hàng".
- File: `admin/orders/components/order-refunds-box.tsx`, `admin/payments/components/complete-refund-modal.tsx`. Kiểm tra: frontend `tsc --noEmit`, lint (xem kết quả cuối phiên).
- Còn tồn đọng: chưa tự điền mã giao dịch từ webhook SePay tiền ra.

## Sửa: trang QR không tự chuyển sang "Thanh toán thành công" (polling đi qua ngrok)

**Nguyên nhân thật**: `getPaymentStatus` dùng `publicPaymentApi` → `NEXT_PUBLIC_PAYMENT_API_URL` (tunnel ngrok). Ngrok gói free trả trang cảnh báo HTML cho GET trình duyệt không có header riêng (không có `Authorization` nên không được miễn) → fetch lỗi CORS, hook nuốt lỗi → khách mãi thấy "Đang chờ thanh toán" dù backend đã `paid` (đã kiểm tra: `GET localhost:4000/api/payments/<mã>/status` trả `paid`).
**Sửa**: `publicPaymentApi` trong `frontend/src/lib/api.ts` gọi `API_URL` thường; tunnel chỉ cần cho webhook SePay đi vào (và `POST /payments` vẫn qua `paymentApi`, có `Authorization` nên không bị cảnh báo).
**Kiểm tra**: frontend `tsc --noEmit`, lint (xem lệnh chạy cuối phiên). Chưa thử trên trình duyệt với giao dịch thật.

## Kiểm tra: không thấy email cảnh báo sắp hết hàng

Luồng: `InventoryService.alertLowStock` (gọi sau khi trừ kho do đặt đơn / sửa đơn / tạo đơn thủ công và khi điều chỉnh kho âm) → thông báo web cho nhân viên + email tới admin và nhân viên có quyền `inventory` (`UsersService.findInventoryAlertContacts`, gửi bằng `MailService.trySend`). Điều kiện báo: Cài đặt bật "cảnh báo sắp hết" và phiên bản **vừa vượt xuống** ngưỡng (`crossedLowStock`).
**Lỗi tìm được và đã sửa**: biến thể đã nằm dưới ngưỡng thì bán tiếp tới 0 không còn cảnh báo "Đã hết hàng" (vì điều kiện `before > threshold`). `crossedLowStock` nay báo thêm khi về 0 từ số dương. File: `backend/src/inventory/cost.ts` + `cost.spec.ts`.
**Hành vi có chủ đích (không sửa)**: chỉ báo 1 lần khi vượt ngưỡng; hàng đã dưới ngưỡng từ trước (nhập tay vào DB, đổi ngưỡng cao lên) không phát cảnh báo; gửi email lỗi chỉ ghi log cảnh báo `Không gửi được email …` (không hiện trên giao diện).
**Kiểm tra**: backend lint ✓, `npm test` 56 suites / 256 tests ✓, build ✓. Chưa xác định được nguyên nhân cụ thể của lần không nhận mail của người dùng (cần log backend).

## Cảnh báo tồn kho: thêm bản tóm tắt hằng ngày (hàng đã thấp từ trước)

**Chẩn đoán từ ảnh chụp**: 2 phiên bản (IP17, IP18) tồn 4 ≤ ngưỡng 5 nhưng không có thông báo/email, vì cảnh báo cũ chỉ phát khi phiên bản *vừa vượt xuống* ngưỡng; hàng đã thấp sẵn (nhập thẳng / đổi ngưỡng) thì không bao giờ vượt nên không báo.
**Đã làm**: `LowStockDigestService` (module `inventory`): job nền, 30 giây sau khi khởi động rồi mỗi 30 phút kiểm tra; nếu có phiên bản tồn ≤ ngưỡng, Cài đặt bật cảnh báo và đã ≥ 24 giờ kể từ lần gửi trước thì gửi 1 thông báo web + email tóm tắt (tối đa 20 dòng) cho admin và nhân viên quyền `inventory`. Lần gửi cuối lưu trong collection mới `inventory_alert_states` (giành quyền gửi nguyên tử, khởi động lại không gửi lặp). Nội dung dựng ở `low-stock-digest.ts` (hàm thuần).
**File**: `backend/src/inventory/{low-stock-digest.ts,low-stock-digest.service.ts,schemas/inventory-alert-state.schema.ts,inventory.module.ts}` + 2 spec mới; `docs/ARCHITECTURE.md` (hàng `inventory`).
**Kiểm tra**: backend lint ✓, `npm test` 58 suites / 263 tests ✓, build ✓. Chưa xác nhận email thực sự vào hộp thư.
**Lưu ý**: bản tóm tắt đầu tiên sẽ gửi ngay sau khi khởi động lại backend (chưa có bản ghi lần gửi trước).

## Bỏ đăng nhập Facebook; nút Google cùng kiểu nút social

- **Gỡ Facebook** (đăng nhập, không phải kênh bán "Facebook" của đơn thủ công): backend xoá `POST /auth/facebook`, `AuthService.loginWithFacebook`, `facebook-identity.client.ts`, `dto/facebook.dto.ts`, biến `FACEBOOK_APP_ID/SECRET` trong `.env.example`; frontend xoá `facebook-button.tsx`, `facebook-sdk.ts`, `useFacebookLogin.ts`, `loginWithFacebook` trong `auth/api.ts`, `FacebookIcon`, biến `NEXT_PUBLIC_FACEBOOK_APP_ID`. `auth.service.spec.ts`: thay khối test Facebook bằng test `loginWithGoogle` (chưa cấu hình, sai client id, email chưa xác minh, nhân viên → mã 2 lớp, tạo tài khoản mới). README bỏ link `docs/SOCIAL_LOGIN.md` (file chưa từng tồn tại), `docs/ARCHITECTURE.md` ghi "đăng nhập (Google)".
- **Nút Google**: `google-button.tsx` hiển thị nút `button-social` (logo + "Tiếp tục với Google", cùng kích thước/viền/bo tròn nút Facebook cũ). Google chỉ cấp ID token qua nút iframe của họ nên nút thật được vẽ **trong suốt** (`.google-social-overlay`, `opacity: .01`) và phóng bằng `transform: scale` (đo bằng `ResizeObserver`) để phủ kín nút hiển thị. CSS thêm `.google-social*` trong `globals.css`.
- **Kiểm tra**: xem lệnh chạy cuối phiên. Chưa thử trên trình duyệt: cần xem nút Google bấm được trên toàn bề mặt.
- **Tồn đọng**: backend phải được khởi động lại sau khi điền `GOOGLE_CLIENT_ID` (backend đang chạy vẫn báo "chưa được cấu hình").

## Thêm: xoá đơn hàng (chỉ admin)

- **Quy tắc** (theo lựa chọn của người dùng: xoá hẳn, chỉ đơn huỷ/hết hạn, chỉ admin, có hàng loạt): xoá được khi `status = cancelled`, `paymentStatus` ≠ `paid`, `receivedAmount` = 0 và chưa có khoản hoàn tiền (`RefundsService.totalForOrder`). Đơn đã giao / đã thu tiền phải giữ lại cho hóa đơn, đối soát, báo cáo. Điều kiện lặp lại trong lệnh `deleteOne` nên đơn vừa nhận tiền / đổi trạng thái giữa chừng không bị xoá nhầm (409). Tồn kho và lượt mã giảm giá đã hoàn lúc huỷ đơn.
- **Backend**: `orders/order-deletion.service.ts` (+ spec), `OrderBulkService.deleteMany`, route `DELETE /admin/orders/:id` và `POST /admin/orders/bulk/delete` với `@StaffAccess()` (chỉ admin, ghi đè quyền `orders` của controller); đăng ký trong `orders.module.ts`; `docs/ARCHITECTURE.md` (bảng use case của `orders`).
- **Frontend** (`features/admin/orders`): `api.ts` (`deleteOrder`, `deleteOrders`), `order-labels.ts` (`canDeleteOrder`), nút "Xoá đơn" ở chi tiết đơn (`order-actions.tsx`, xong thì về danh sách) và ở thanh chọn nhiều đơn (`admin-orders.tsx`, `useAdminOrders.bulkDelete`); chỉ hiện với admin.
- **Kiểm tra**: backend lint ✓, `npm test` 59 suites / 274 tests ✓, build ✓; frontend `tsc --noEmit` ✓, lint ✓. Chưa thử trên trình duyệt / DB thật.
- **Còn tồn đọng**: thông báo cũ của khách trỏ tới đơn đã xoá sẽ ra "không tìm thấy". Chưa có xoá đơn ngay trên dòng danh sách (chỉ qua chọn nhiều hoặc trang chi tiết).

## Sửa: sản phẩm chọn được cả danh mục gốc

- Trước đây backend (`ProductsService.validateCategory`, bulk đổi danh mục ở `ProductAdminService`) và form (`product-form-validation.ts`) bắt buộc danh mục con. Nay chỉ kiểm danh mục có tồn tại; chọn danh mục gốc hay con đều được.
- Frontend: `category-tree.tsx` cho chọn radio ở danh mục gốc (nhãn "Gốc"), `product-bulk-bar.tsx` thêm mục "<tên> (danh mục gốc)" vào từng nhóm. `product-admin.service.spec.ts` đổi test tương ứng (gốc/con hợp lệ, danh mục không tồn tại bị chặn).
- Không cần sửa phần hiển thị: lọc theo danh mục của khách / admin và các section trang danh mục vốn đã lấy `findDescendantIds` (gồm chính danh mục đó), nên sản phẩm gắn thẳng vào danh mục gốc vẫn hiện khi xem danh mục gốc.
- **Kiểm tra**: backend lint ✓, `npm test` 59 suites / 275 tests ✓, build ✓; frontend `tsc --noEmit` ✓, lint ✓. Chưa thử trên trình duyệt.
- **Lưu ý**: sản phẩm gắn thẳng vào danh mục gốc sẽ không hiện khi khách lọc theo một danh mục con của nó.

## Sửa: sửa sản phẩm xong không bị đá ra; bấm "Tất cả sản phẩm" luôn về danh sách

- **Lỗi 1**: lưu sản phẩm đang sửa xong thì tự quay về danh sách. **Lỗi 2**: đang ở form sửa, bấm "Tất cả sản phẩm" ở menu vẫn ở form vì cùng route `/admin/products` nên component không đổi, chế độ sửa chỉ nằm trong state.
- **Sửa** (`features/admin/products/hooks/useAdminProducts.ts`, `admin-products.tsx`, `product-list-screen.tsx`, 2 `page.tsx` bọc `Suspense`): chế độ sửa nay nằm trên URL `/admin/products?edit=<id>` (sản phẩm tải bằng `useApiQuery`). Menu về `/admin/products` → hết `?edit` → hiện danh sách (vẫn giữ bộ lọc / trang vì danh sách chỉ bị ẩn). Lưu khi sửa: ở lại trang, hiện thông báo, tải lại sản phẩm và dựng lại form (key theo `updatedAt`, vì ảnh blob đã upload xong bị thu hồi nên không giữ state cũ), danh sách tải lại ngầm. Thêm mới xong vẫn về danh sách; "Quay lại danh sách" và nhân bản (mở form sửa bản sao) giữ như cũ. Nút trình duyệt Back từ form sửa về danh sách.
- **Kiểm tra**: frontend `tsc --noEmit` ✓, lint ✓, `next build` ✓. Chưa thử trên trình duyệt.

## Sửa: không tạo được vận đơn (thiếu mã quận/huyện, sản phẩm thiếu kích thước)

- **Lỗi 1** "Địa chỉ nhận thiếu tỉnh/quận/phường": `OrderWaybillService.create` và `ShipmentsService.create` bắt buộc `districtId`. Địa chỉ theo đơn vị hành chính mới (tỉnh → xã, không còn quận/huyện) lấy từ ViettelPost không có `DISTRICT_ID` nên đơn nào cũng bị chặn. Nay chỉ bắt buộc tỉnh + phường/xã; thiếu quận thì gửi `RECEIVER_DISTRICT`/`SENDER_DISTRICT` = 0 (`viettelpost-waybill.ts`). **Chưa thử với ViettelPost thật**: nếu ViettelPost vẫn đòi mã quận, nó sẽ trả lý do và hiện ra ở form tạo vận đơn.
- **Lỗi 2** "Chưa khai đủ khối lượng / kích thước": 43/45 sản phẩm không có dài/rộng/cao. Đã điền kích thước hộp đóng gói gần đúng theo loại hàng bằng script một lần (dữ liệu, không phải code).
- **Kiểm tra**: backend lint ✓, `npm test` 59 suites / 275 tests ✓, build ✓.
- **Tồn đọng**: lần xoá DB trước đã xoá cả `shipping_settings` / `payment_settings` / `store_settings` (cấu hình kho lấy hàng, token ViettelPost, tài khoản/khoá SePay) → phải nhập lại ở Cài đặt (hoặc env `VIETTELPOST_*`).

## Đổi: "Tạo vận đơn" ghi vào file Excel (import ViettelPost sau) thay vì gọi API

- **Yêu cầu** (đã chốt với người dùng): bấm Tạo vận đơn thì gom vào một file Excel để import lên ViettelPost sau; tải file xong thì làm trống danh sách; đơn sang "Chờ lấy hàng" ngay, mã vận đơn nhập sau.
- **Backend**: `OrderWaybillService.create` chuyển đơn `confirmed → awaiting_pickup`, ghi `shipment.exportStatus='pending'` + thông số gói hàng, **không còn gọi `ShipmentsService.create`** (code gọi API vẫn còn, chưa xoá). `OrderWaybillExportService` (hàng đợi, xuất .xlsx bằng `common/export/xlsx`, đánh dấu đã import), `waybill-sheet.ts` (cột file), `assignTrackingCode`, `cancel` không gọi ViettelPost cho vận đơn qua Excel, huỷ đơn / sửa đơn nhận biết vận đơn chưa có mã. Route mới: `GET waybills/pending`, `POST waybills/export`, `POST waybills/exported`, `PATCH :id/tracking-code`. Schema `OrderShipment` thêm `exportStatus/exportQueuedAt/exportedAt/length/width/height/payer/note`.
- **Frontend** (`features/admin/orders`): trang `/admin/orders/waybills` ("Vận đơn chờ xuất": danh sách, Tải file Excel, Đã import lên ViettelPost) + mục menu Đơn hàng; nút "Nhập mã vận đơn" ở chi tiết đơn; chữ trong form tạo vận đơn, cột mã vận đơn và hộp Vận chuyển hiện "Chờ xuất file / Đã import, chờ nhập mã". `downloadFile` (`lib/api.ts`) hỗ trợ POST.
- **Kiểm tra**: backend lint ✓, `npm test` 62 suites / 291 tests ✓, build ✓; frontend `tsc --noEmit` ✓, lint ✓, build (xem bên dưới).
- **Chưa làm / tồn đọng**: tên cột file là bản ước lượng theo mẫu "tạo đơn hàng loạt" của ViettelPost, **chưa đối chiếu với file mẫu thật** — nếu ViettelPost báo sai cột thì sửa `WAYBILL_SHEET_HEADERS` trong `waybill-sheet.ts`. Webhook hành trình chỉ khớp đơn sau khi đã nhập mã vận đơn. Chưa thử trên trình duyệt.


## Bỏ: chức năng "In vận đơn"

- **Lý do**: nút gọi API in nhãn của ViettelPost, chỉ dùng được khi có token và mã vận đơn thật; bản demo không gửi hàng thật nên bỏ để tránh báo lỗi.
- **Backend**: xoá route `POST /admin/orders/waybills/print`, `OrderWaybillService.print`, `ShipmentsService.printLabel`, biến `VIETTELPOST_PRINT_URL` khỏi `.env.example`.
- **Frontend** (`features/admin/orders`): bỏ nút "In vận đơn" ở chi tiết đơn và ở thanh thao tác hàng loạt, cùng `printWaybills` (api) / `print` / `bulkPrint` (hook). `docs/ARCHITECTURE.md` bỏ chữ "in nhãn".
