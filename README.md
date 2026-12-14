# Lingua

Website học và ôn ngoại ngữ do cộng đồng cùng xây: ai cũng đăng được bài viết, bài học, bộ từ vựng bằng bất kỳ ngôn ngữ nào.
Đã có **giai đoạn 1** (nền tảng): tài khoản, đăng nội dung, kho cá nhân, kiểm duyệt, trang quản trị.
Và **giai đoạn 2** (học và thi):
- **Bộ đề thi** với bốn loại câu hỏi (một đáp án, nhiều đáp án, đúng/sai, điền từ), giới hạn thời gian, tự lưu bài, nộp bài và chấm tự động, làm lại, bật/tắt xem đáp án. Mỗi lượt làm giữ bản chụp đề lúc bắt đầu nên sửa đề không làm đổi kết quả cũ. Đáp án đúng không bao giờ gửi xuống trình duyệt trước khi nộp.
- **Học từ vựng**: thẻ ghi nhớ lặp lại ngắt quãng (6 hộp: 0, 1, 3, 7, 14, 30 ngày) tại `/c/<id>/on-tap`, và luyện tập trắc nghiệm nghĩa tại `/c/<id>/luyen-tap`.

Và **giai đoạn 3** (lớp học):
- **Lớp public**: ai cũng xem và tham gia được, tài liệu lớp thấy được cho mọi người. **Lớp private**: chỉ thành viên thấy, vào bằng link mời `/moi/<mã>`. Mã 22 ký tự ngẫu nhiên; chủ lớp tạo lại mã (link cũ hết hiệu lực) hoặc xóa thành viên tại `/lop/<id>/quan-ly`. Mở link mời không tự tham gia, phải bấm "Tham gia lớp".
- **Gói**: tạo lớp private cần cờ gói. Quản trị viên bật/tắt tay ở Quản trị, Người dùng, nút "Bật gói" / "Tắt gói". Tắt cờ không ảnh hưởng lớp private đã có, chỉ chặn tạo lớp private mới.
- Chủ lớp đăng tài liệu riêng của lớp (`/viet?lop=<id>`), giao bộ đề và bộ từ vựng cho lớp, và xem kết quả từng thành viên.

Xếp hạng (giai đoạn 4) sẽ làm sau (xem `docs/superpowers/specs/`).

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
