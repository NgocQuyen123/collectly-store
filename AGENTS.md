# Hướng dẫn cho AI agent và người đóng góp

Collectly Store: web bán thiết bị công nghệ. `backend/` (NestJS + MongoDB), `frontend/` (Next.js 16), `database/` (script Mongo).

**Đọc [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) trước khi viết code.** File đó là chuẩn kiến trúc; file này là tóm tắt các luật bắt buộc.

## Luật bắt buộc

### Chung
- Code mới phải theo kiến trúc trong `docs/ARCHITECTURE.md`, **kể cả khi code cũ xung quanh làm khác**. Code cũ sai kiến trúc được liệt kê ở mục 5 của file đó — không bắt chước.
- Không tự ý refactor lớn ngoài phạm vi yêu cầu. Thấy chỗ sai kiến trúc ngoài phạm vi → ghi chú lại, không sửa lan man.
- Không thêm thư viện mới khi chưa được yêu cầu.
- Tên biến/hàm/file bằng tiếng Anh; text hiển thị cho người dùng và message lỗi bằng tiếng Việt.
- Không commit secret. Biến môi trường mới → thêm vào `backend/.env.example` với giá trị rỗng. Không đọc hay in nội dung `backend/.env`.

### Backend (`backend/src`)
- Modular monolith: mỗi domain một thư mục `<module>/` gồm `module`, `controller`, `service`, `dto/`, `schemas/`, `*.spec.ts`.
- Controller mỏng: route + guard + DTO + gọi 1 method service. Nghiệp vụ nằm trong service.
- Service chỉ inject Mongoose Model của collection **module mình sở hữu**. Cần dữ liệu module khác → gọi service đã `export` của module đó.
- Gọi API ngoài qua `*.client.ts`, không `fetch` trực tiếp trong service.
- Hạ tầng dùng chung (auth guard, `@CurrentUser()`, cloudinary, rate-limit) nằm trong `common/`; `common/` không import module nghiệp vụ.
- Mẫu tham khảo: backend `orders/` + `payments/`, frontend `features/payments/`.
- Mọi `@Body()`/`@Query()` dùng DTO `class-validator`. Route admin: `@UseGuards(JwtAuthGuard, AdminGuard)`.
- Đọc env qua `ConfigService`, không `process.env` trong service.
- Tiền là số nguyên VND. Trừ tồn kho / đổi trạng thái đơn phải dùng update có điều kiện (nguyên tử).
- Service > 300 dòng → tách theo use case.

### Frontend (`frontend/src`)
- `app/**/page.tsx` chỉ render component từ `features/`, không chứa logic.
- Gọi backend: `features/<x>/api.ts` → `lib/api.ts`. Không `fetch` trong component/hook, không tự tính `API_URL`.
- Token/user: chỉ qua `lib/auth-storage.ts`, không `localStorage.getItem("collectly-token")` rải rác. Upload file: `uploadFile` trong `lib/api.ts`.
- State + effect → custom hook trong `features/<x>/hooks/`. Component > 250 dòng hoặc > ~8 `useState` → tách.
- `features/A` không import `features/B` (trừ `import type` và `api.ts` của feature sở hữu dữ liệu). `components/`, `lib/` không import `features/`.
- Style: trang khách dùng class trong `app/globals.css`; trang admin dùng Tailwind. Không trộn trong một feature.
- Next.js 16 có breaking change — đọc `frontend/AGENTS.md` trước khi dùng API của Next.

## Kiểm tra trước khi báo xong
- Backend (trong `backend/`): `npm run lint`, `npm test`, `npm run build`.
- Frontend (trong `frontend/`): `npm run lint`, `npx tsc --noEmit`.
- Báo đúng kết quả; lệnh nào không chạy được thì nói rõ.

## Sau mỗi nhiệm vụ
Cập nhật `PROJECT_OVERVIEW.md`: phần đã làm, file thay đổi, kết quả kiểm tra thực tế, việc còn tồn tại.
Nếu thay đổi làm lệch kiến trúc → cập nhật `docs/ARCHITECTURE.md` trong cùng thay đổi và nêu lý do.
