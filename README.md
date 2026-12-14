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

Và **giai đoạn 4** (xếp hạng):
- **Bảng xếp hạng** toàn trang, theo ngôn ngữ (`/xep-hang`) và theo lớp (`/lop/<id>/xep-hang`), theo tuần hoặc mọi thời gian. Trang cá nhân hiện điểm và hạng của người đó.
- Điểm **tính khi đọc** từ kết quả bài thi và ôn từ vựng (không có bảng điểm riêng), nên nội dung bị gỡ hoặc người dùng bị khóa biến khỏi bảng ngay. Điểm đề dùng bản chụp câu hỏi của lượt làm, nên sửa đề không đổi điểm cũ.
- Chống cày điểm: chỉ lượt tốt nhất mỗi đề, không tính đề hoặc bộ từ vựng tự tạo, không tính lượt nộp trễ. Bảng công khai chỉ tính nội dung công khai từ 5 câu trở lên và giới hạn điểm đề từ cùng một tác giả.

### Luật điểm

Mọi hằng số nằm ở `RANKING` trong `src/server/ranking/rules.ts`; muốn đổi luật chỉ cần sửa ở đó.

| Hằng số | Giá trị | Ý nghĩa |
|---|---|---|
| `MIN_QUESTIONS_PUBLIC` | 5 | Đề công khai cần ít nhất ngần này câu mới lên bảng toàn trang và theo ngôn ngữ |
| `QUESTION_WEIGHT` | 5 | Điểm mỗi câu đúng hoàn toàn: điểm đề = tỉ lệ đúng × 5 × số câu |
| `MAX_WEIGHTED_QUESTIONS` | 20 | Số câu tối đa được tính, nên mỗi đề tối đa 100 điểm |
| `PER_AUTHOR_CAP` | 300 | Điểm đề từ cùng một tác giả cộng lại tối đa (bảng công khai) |
| `VOCAB_DAILY_CAP` | 50 | Điểm từ vựng tối đa mỗi người mỗi ngày (1 điểm cho mỗi từ nhớ đúng, mỗi từ một lần mỗi ngày) |
| `TZ` | `Asia/Ho_Chi_Minh` | Tuần bắt đầu thứ Hai 00:00, ngày bắt đầu 00:00 theo giờ này |

Bảng theo lớp chỉ tính thành viên hiện tại và nội dung của lớp (tài liệu lớp hoặc nội dung được giao), không áp ngưỡng 5 câu và trần theo tác giả.

### Dữ liệu mẫu

`npx prisma db seed` thêm nội dung thật bằng tiếng Nhật (JLPT N5) và tiếng Anh (A2 đến B1): 11 bộ từ vựng, 12 bài học, 9 bộ đề thi, đăng bởi tài khoản "Lingua Team", cùng 6 học viên mẫu đã làm đề và ôn từ để bảng xếp hạng có dữ liệu. Có thể chạy lại an toàn (không tạo trùng). Đặt `SEED_DEMO=0` để bỏ học viên mẫu, `SEED_PASSWORD` để đặt mật khẩu cho các tài khoản mẫu (mặc định ngẫu nhiên, không đăng nhập được).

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
