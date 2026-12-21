# Collectly Store

Website thương mại điện tử bán thiết bị công nghệ, xây dựng trong học phần **Cơ sở dữ liệu phi quan hệ (NoSQL)**.

## Công nghệ

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: NestJS, TypeScript
- Cơ sở dữ liệu: MongoDB (Mongoose)

## Cấu trúc thư mục

```
collectly-store/
├── frontend/   # Next.js (http://localhost:3000)
├── backend/    # NestJS API (http://localhost:4000)
└── README.md
```

## Yêu cầu

- Node.js bản LTS
- Một chuỗi kết nối MongoDB (`MONGODB_URI`)

## Hướng dẫn chạy

### 1. Cấu hình biến môi trường

**Windows (CMD):**

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env.local
```

**macOS / Linux:**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Mở các file vừa tạo và điền giá trị:

`backend/.env`

```
PORT=4000
MONGODB_URI=<chuoi-ket-noi-mongodb-cua-ban>
FRONTEND_URL=http://localhost:3000
JWT_SECRET=<chuoi-bi-mat-ngau-nhien>
OTP_HASH_SECRET=<chuoi-bi-mat-ngau-nhien-khac>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=<email-gmail-cua-ban>
SMTP_PASSWORD=<google-app-password>
SMTP_FROM=<email-gmail-cua-ban>
```

`frontend/.env.local`

```
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Để gửi OTP đặt lại mật khẩu, bật xác minh 2 bước cho tài khoản Google, tạo App Password và điền vào `SMTP_PASSWORD`. Không dùng mật khẩu Gmail thông thường và không commit `backend/.env` lên Git.

Đăng nhập Google: tạo OAuth Client ID (Web application, Authorized JavaScript origins `http://localhost:3000`) rồi điền cùng một giá trị vào `GOOGLE_CLIENT_ID` (backend/.env) và `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (frontend/.env.local); khởi động lại cả hai.

### 2. Cài thư viện

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 3. Chạy project

Mở 2 terminal:

```bash
# Terminal 1: Backend
cd backend
npm run start:dev
```

```bash
# Terminal 2: Frontend
cd frontend
npm run dev
```

### 4. Truy cập

- Frontend: http://localhost:3000
- Backend: http://localhost:4000

## Lỗi thường gặp

- **Cổng bị chiếm (`EADDRINUSE`)**: đổi `PORT` trong `backend/.env`.
- **Không kết nối được MongoDB**: kiểm tra lại `MONGODB_URI`.
- **Lỗi CORS**: kiểm tra `FRONTEND_URL` trong `backend/.env`.
- **Sửa `.env` không có tác dụng**: tắt server (`Ctrl + C`) rồi chạy lại.

## Các module chính

- `backend/src/products` và `frontend/src/features/products`: danh sách, chi tiết và API sản phẩm.
- `backend/src/categories` và `frontend/src/features/categories`: danh sách và API danh mục.
- `backend/src/auth` và `frontend/src/features/auth`: đăng ký, đăng nhập; mật khẩu được băm trước khi lưu.
- Quên mật khẩu: gửi OTP qua Gmail SMTP; mã hết hạn sau 10 phút và bị xóa sau khi đổi mật khẩu thành công.
- `backend/src/users` và `frontend/src/features/users`: xem và cập nhật hồ sơ cá nhân.

API đọc sản phẩm/danh mục công khai. Tạo, sửa, xóa sản phẩm/danh mục yêu cầu tài khoản admin. Tài khoản đăng ký mới có vai trò `customer`; để cấp quyền admin trong môi trường phát triển, chạy trong mongosh:

```javascript
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

Các endpoint API nằm dưới tiền tố `/api`.
