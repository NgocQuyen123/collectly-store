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
```

`frontend/.env.local`

```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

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
