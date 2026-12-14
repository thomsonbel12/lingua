# Lingua

Website học và ôn ngoại ngữ do cộng đồng cùng xây: ai cũng đăng được bài viết, bài học, bộ từ vựng bằng bất kỳ ngôn ngữ nào.
Đây là **giai đoạn 1** (nền tảng): tài khoản, đăng nội dung, kho cá nhân, kiểm duyệt, trang quản trị.
Lớp học, bài thi, xếp hạng sẽ làm ở các giai đoạn sau (xem `docs/superpowers/specs/`).

## Chạy bằng Docker

```bash
cp .env.example .env        # đổi ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up --build
```

Mở http://localhost:3000. Lần khởi động đầu tự migrate cơ sở dữ liệu, thêm các ngôn ngữ mặc định và tạo tài khoản quản trị
từ `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Khi chạy sau HTTPS, đặt `COOKIE_SECURE=true`.

## Chạy khi phát triển

```bash
npm install
cp .env.example .env        # cần PostgreSQL có hai cơ sở dữ liệu: lingua, lingua_test
npx prisma migrate dev && npx prisma db seed
npm run dev                 # http://localhost:3000
```

## Kiểm thử

```bash
npm test                    # logic nghiệp vụ (Vitest, cần PostgreSQL)
npm run e2e                 # giao diện (Playwright)
```

## Biến môi trường

| Tên | Ý nghĩa |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL |
| `TEST_DATABASE_URL` | Cơ sở dữ liệu dùng cho kiểm thử |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Tài khoản quản trị tạo khi seed (chỉ tạo nếu chưa có) |
| `COOKIE_SECURE` | `true` khi chạy qua HTTPS |
