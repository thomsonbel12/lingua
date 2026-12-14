# Hướng thiết kế

**Cảm giác:** xấp thẻ từ trên bàn học: giấy sáng ngả xanh ngọc, mực ngọc đậm, nét bút dạ vàng. Nhiều ngôn ngữ cùng sống trên một trang nên chữ là nhân vật chính.

| Token | Giá trị |
|---|---|
| Giấy `--paper` | `#F2F6F3` |
| Mặt thẻ `--card` | `#FFFFFF` |
| Mực `--ink` | `#10302A` |
| Mực nhạt `--ink-soft` | `#4C6862` |
| Ngọc `--jade` | `#0E7C6B` (đậm hơn: `--jade-deep #0A5A4D`) |
| Bút dạ `--marker` | `#FFD43B` (chỉ làm nét highlight, không làm nền nút chính) |
| Đỏ son `--lacquer` | `#D6362D` (lỗi, gỡ) |
| Viền `--line` | `#C9D8D2` |

**Chữ:** Bricolage Grotesque (tiêu đề, co giãn theo độ rộng), Be Vietnam Pro (nội dung; thiết kế cho dấu tiếng Việt). Dự phòng cho CJK / Ả Rập / Thái qua font hệ thống. Nội dung dài tối đa ~68 ký tự một dòng.

**Điểm nhấn duy nhất:** tường lời chào ở trang chủ: "xin chào" bằng nhiều thứ tiếng, bấm vào để lọc nội dung theo ngôn ngữ đó.

**Quy tắc:**
- Bóng đổ cứng lệch (`4px 4px 0 var(--ink)` cho thẻ chính, nhỏ hơn cho nút) thay cho bóng xám mềm.
- Bo góc theo vai trò: thẻ nội dung 6px, nút 10px, nhãn trạng thái tròn hẳn, ô nhập 8px.
- Không dùng chữ in hoa cho nhãn, không dấu chấm giữa để nối thông tin, không mũi tên thêm vào nút.
- Chuyển động chỉ khi người dùng bấm (nút nhấn xuống, thẻ lật nhẹ); tôn trọng `prefers-reduced-motion`.
- Mọi trạng thái rỗng là lời mời hành động; lỗi nói rõ chuyện gì xảy ra và cách sửa.
- Tiêu chí "đẹp" để tự chấm: (1) không giống mẫu SaaS mặc định, (2) chữ Nhật/Ả Rập/Thái đẹp ngang chữ Việt, (3) 375px vẫn thoáng, (4) focus nhìn thấy, (5) mỗi trang chỉ một điểm nhấn.

**Ví dụ thành phần:** thẻ nội dung (tiêu đề, ngôn ngữ, loại, tác giả, bóng cứng); nút chính (ngọc đậm, chữ trắng, nhấn xuống 2px khi bấm); nhãn trạng thái ("Đang chờ duyệt" nền bút dạ).
