# Thiết kế: Nền tảng học và ôn luyện ngoại ngữ cộng đồng

Ngày: 2026-12-14. Trạng thái: chờ người dùng duyệt.

## 1. Mục đích (vì sao)

Một website cho **bất kỳ ai** học và ôn ngoại ngữ, **bất kỳ ngôn ngữ nào**. Nội dung do chính cộng đồng tạo ra: ai cũng đăng được bài viết, bài học, bộ từ vựng, bộ đề thi; ai cũng tạo được lớp học. Người học làm bài thi, ôn từ vựng, và cạnh tranh qua bảng xếp hạng.

## 2. Mục tiêu / Không mục tiêu / Điều phải tránh

**Mục tiêu**
- Đăng ký và dùng miễn phí. Mọi chức năng học đều miễn phí.
- Hỗ trợ nhiều ngôn ngữ: mỗi nội dung gắn một ngôn ngữ (người dùng chọn từ danh sách, có thể thêm ngôn ngữ mới).
- Lớp học public (ai cũng vào) và private (chỉ vào bằng link mời). Lớp có tài liệu riêng.
- Kho nội dung cá nhân: bài học, bộ từ vựng, bộ đề thi.
- Kiểm duyệt chủ yếu tự động, cộng với báo cáo của người dùng và một hàng chờ cho quản trị viên.
- Xếp hạng công bằng, khó gian lận.

**Không mục tiêu (bản đầu)**
- Thanh toán thật. Chỉ làm sẵn "gói", quản trị viên bật tay.
- Chấm tự luận / nói / viết bằng AI.
- Ứng dụng di động riêng (web dùng được trên điện thoại là đủ).
- Video / gọi trực tuyến trong lớp.
- Kiểm duyệt bằng AI (chừa chỗ gắn sau).

**Điều phải tránh (dù chạy được vẫn coi là thất bại)**
- Trang bị spam hoặc nội dung độc hại tràn lan.
- Nội dung lớp private bị lộ cho người ngoài lớp.
- Bảng xếp hạng bị "cày điểm" dễ dàng (tự tạo đề rồi tự làm để lên hạng).
- Khóa tính năng học cơ bản sau tường phí.

## 3. Ràng buộc

- Giao diện chính bằng tiếng Việt; nội dung học có thể bằng bất kỳ ngôn ngữ nào (phải hiển thị đúng Unicode, kể cả chữ CJK, Ả Rập, Thái...). Có chừa chỗ dịch giao diện sang ngôn ngữ khác sau này.
- Chạy được trên điện thoại và máy tính (responsive).
- Bản đầu chạy trên một máy chủ đơn giản, dễ triển khai bằng Docker.

**Yêu cầu giao diện (người dùng yêu cầu): UI phải đẹp.** Giao diện có phong cách riêng, nhất quán, không dùng mẫu mặc định; chữ, màu, khoảng cách, trạng thái rỗng/đang tải/lỗi đều được chăm chút; mượt trên điện thoại. Mỗi giai đoạn đều phải đạt mức này, không để dành đến cuối. Khi lập kế hoạch và xây giao diện sẽ dùng kỹ năng frontend-design.

## 4. Các hướng đã cân nhắc

| Hướng | Ưu | Nhược |
|---|---|---|
| **A. Tự viết máy chủ + cơ sở dữ liệu** (đã chọn) | Toàn quyền kiểm soát, không phụ thuộc bên thứ ba | Nhiều việc nhất (đăng nhập, bảo mật, lưu file), tự lo chỗ chạy |
| B. Giao diện web + dịch vụ nền có sẵn (Supabase) | Nhanh, nhiều thứ có sẵn | Phụ thuộc dịch vụ ngoài |
| C. Trang đơn giản trong Claude | Có bản xem trong vài phút | Không đủ cho đăng nhập, link mời, kiểm duyệt |

Người dùng chọn **A**.

## 5. Các lựa chọn kỹ thuật (do Claude quyết, người dùng chưa xác nhận)

- **Ứng dụng:** Next.js (TypeScript), một dự án chung cho giao diện và máy chủ.
- **Cơ sở dữ liệu:** PostgreSQL, truy cập qua Prisma.
- **Đăng nhập:** email + mật khẩu (băm bằng argon2), phiên lưu bằng cookie. Đăng nhập Google để sau.
- **Lưu file** (ảnh, âm thanh, tài liệu): ban đầu lưu trên đĩa máy chủ qua một lớp trừu tượng, để sau đổi sang S3 không phải viết lại.
- **Triển khai:** Docker Compose (ứng dụng + PostgreSQL).
- **Kiểm thử:** kiểm thử tự động cho các quy tắc quan trọng (phân quyền lớp, tính điểm, link mời).

## 6. Mô hình nghiệp vụ

**Vai trò:** người dùng thường; chủ lớp / giáo viên (người tạo lớp); thành viên lớp; quản trị viên.

**Nội dung** (mỗi loại có ngôn ngữ, tiêu đề, tác giả, trạng thái hiển thị):
- *Bài viết:* văn bản có định dạng, ảnh.
- *Bài học:* nội dung có định dạng, có thể kèm file/âm thanh.
- *Bộ từ vựng:* danh sách từ (từ, nghĩa, phiên âm, ví dụ, âm thanh tùy chọn).
- *Bộ đề thi:* danh sách câu hỏi. Bản đầu có trắc nghiệm một đáp án, nhiều đáp án, điền từ, đúng/sai; chấm tự động. Có thể đặt thời gian làm bài.

**Hiển thị:** nội dung cá nhân có ba mức: công khai, chỉ ai có link, riêng tư. Nội dung đăng trong lớp thuộc về lớp và theo quyền của lớp.

**Lớp học:**
- Public: ai cũng xem và tham gia được; tài liệu lớp thấy được cho mọi người.
- Private: chỉ thành viên thấy. Vào lớp bằng **link mời** chứa mã ngẫu nhiên khó đoán; chủ lớp có thể tạo lại mã (làm link cũ vô hiệu) hoặc xóa thành viên.
- **Tạo lớp private cần gói trả phí.** Mỗi tài khoản có cờ "được tạo lớp private". Bản đầu quản trị viên bật/tắt thủ công. Tạo lớp public thì miễn phí cho mọi người. Nếu gói hết hạn, lớp private đã tạo được giữ nguyên nhưng không tạo thêm được lớp mới (chi tiết giữ lại: xem mục 9).
- Chủ lớp đăng tài liệu, giao bộ đề / bộ từ vựng cho lớp; thấy kết quả của các thành viên.

**Làm bài thi:** mỗi lần làm là một "lượt làm" lưu câu trả lời, điểm, thời gian. Có thể làm lại; xem đáp án sau khi nộp (chủ đề có thể tắt).

**Xếp hạng:**
- Điểm lấy từ kết quả bài thi và hoạt động ôn từ vựng.
- Chỉ **lượt làm tốt nhất của mỗi đề** được tính (làm lại nhiều lần không cộng dồn).
- Không tính điểm khi làm đề do chính mình tạo.
- Có bảng xếp hạng toàn trang, theo ngôn ngữ, theo lớp; theo tuần và mọi thời gian.

## 7. Kiểm duyệt

1. **Tự động khi đăng:** lọc từ ngữ cấm, nhận diện spam (link lạ, lặp nội dung), giới hạn tốc độ đăng (chặt hơn với tài khoản mới).
2. Nội dung nghi ngờ → **tự ẩn, chờ quản trị viên** xem. Tài khoản vi phạm nhiều có thể bị hạn chế.
3. **Báo cáo:** mọi nội dung có nút báo cáo; đủ số báo cáo thì tự ẩn chờ xử lý.
4. Nội dung trong lớp private không quét chủ động, chỉ xử lý khi có báo cáo.
5. **Hàng chờ quản trị:** duyệt, trả lại, xóa, khóa tài khoản.
6. Điểm gắn thêm AI chấm mức nghi ngờ: để ngỏ, thiết kế bước kiểm duyệt dạng "chuỗi bộ lọc" để thêm sau.

## 8. Các giai đoạn (mỗi giai đoạn có kế hoạch và bản chạy riêng)

1. Nền tảng: tài khoản, đăng bài viết / bài học / bộ từ vựng, kho cá nhân, kiểm duyệt cơ bản, trang quản trị.
2. Học và thi: ôn từ vựng, bộ đề thi, làm bài và chấm điểm.
3. Lớp học: public / private, link mời, tài liệu lớp, giao bài, cờ gói trả phí.
4. Xếp hạng và hoàn thiện: bảng xếp hạng, chống gian lận điểm, giao diện và hiệu năng.

Bước tiếp theo sau khi duyệt tài liệu này: lập kế hoạch chi tiết cho **giai đoạn 1**.

## 9. Việc Claude đã tự quyết (nhỏ, người dùng có thể đổi)

- Tên gọi "gói" thay vì "thanh toán" trong giao diện bản đầu.
- Khi gói hết hạn: lớp private cũ vẫn hoạt động, chỉ không tạo được lớp private mới.
- Loại câu hỏi bản đầu: bốn loại ở mục 6; không có tự luận.
- Danh sách ngôn ngữ có sẵn một số ngôn ngữ phổ biến, người dùng đề xuất thêm, quản trị viên duyệt.
- Giao diện sáng/tối: chỉ làm một giao diện ở bản đầu.

## 10. Việc để cho người xây quyết

- Chọn thư viện soạn thảo văn bản, thư viện giao diện.
- Cách tính điểm cụ thể (công thức) trong khuôn khổ các quy tắc ở mục 6.
- Chi tiết danh sách từ cấm và ngưỡng spam.
