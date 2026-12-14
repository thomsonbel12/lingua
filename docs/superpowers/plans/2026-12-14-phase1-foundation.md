# Giai đoạn 1 – Nền tảng: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một website chạy được, nơi ai cũng đăng ký, đăng bài viết / bài học / bộ từ vựng bằng bất kỳ ngôn ngữ nào, có kho cá nhân, kiểm duyệt cơ bản (tự động + báo cáo + hàng chờ quản trị), giao diện đẹp.

**Architecture:** Một dự án Next.js (App Router, TypeScript). Logic nghiệp vụ nằm trong `src/server/*` (hàm thuần, kiểm thử bằng Vitest trên PostgreSQL thật); trang và server actions chỉ gọi các hàm đó. Nội dung dùng **một bảng `Content`** với `type` = POST | LESSON | VOCAB_SET (DRY); từ vựng nằm ở `VocabItem`. Kiểm duyệt là một chuỗi bộ lọc có thể thêm bộ lọc sau.

**Tech Stack:** Next.js + TypeScript, PostgreSQL + Prisma, `@node-rs/argon2`, Zod, `react-markdown` (không cho HTML thô), Vitest, Playwright, Docker Compose.

**Spec:** `docs/superpowers/specs/2026-12-14-language-learning-platform-design.md`

## Global Constraints

- Giao diện chính bằng **tiếng Việt**; nội dung học bằng bất kỳ ngôn ngữ nào, hiển thị đúng Unicode (CJK, Ả Rập, Thái…). Chừa chỗ dịch giao diện sau (mọi chuỗi UI nằm trong `src/i18n/vi.ts`).
- Responsive: dùng tốt trên điện thoại và máy tính.
- **UI phải đẹp**: phong cách riêng, nhất quán, không dùng mẫu mặc định; có trạng thái rỗng / đang tải / lỗi. Dùng skill `frontend-design`.
- Đăng nhập: email + mật khẩu băm **argon2**, phiên bằng cookie.
- PostgreSQL qua Prisma; triển khai bằng Docker Compose (ứng dụng + PostgreSQL).
- Hiển thị nội dung cá nhân: `PUBLIC` / `UNLISTED` (ai có link) / `PRIVATE`.
- Kiểm duyệt: lọc tự động, nghi ngờ → tự ẩn chờ quản trị; nút báo cáo; đủ báo cáo → tự ẩn; hàng chờ cho quản trị viên.
- Giai đoạn 1 **không** có: lớp học, bài thi, ôn từ vựng, xếp hạng, upload file, thanh toán, AI.
- Ngôn ngữ mới do người dùng đề xuất, quản trị viên duyệt.

## Review Focus

1. Nội dung CJK / Ả Rập / emoji lưu và đọc lại nguyên vẹn (tiêu đề, nội dung, từ vựng).
2. Nội dung `PRIVATE` mở bằng URL trực tiếp bởi người khác → 404 (không lộ là có tồn tại); `UNLISTED` mở được bằng link nhưng không xuất hiện trong danh sách/feed.
3. Nội dung đang chờ duyệt / bị ẩn chỉ tác giả và quản trị viên thấy.
4. Markdown chứa `<script>`, `javascript:` link, HTML thô → bị vô hiệu hóa khi hiển thị.
5. Email đăng ký trùng khác hoa/thường và khoảng trắng thừa → bị từ chối; đăng nhập sai không tiết lộ email có tồn tại hay không.
6. Một người báo cáo cùng một nội dung nhiều lần chỉ tính 1; tác giả không tự báo cáo được nội dung của mình.
7. Tiêu đề rỗng / toàn khoảng trắng, bộ từ vựng không có từ nào → bị từ chối với thông báo tiếng Việt.

---

## Cấu trúc file

```
prisma/schema.prisma           mô hình dữ liệu
prisma/seed.ts                 ngôn ngữ mặc định + tài khoản admin từ biến môi trường
src/server/db.ts               PrismaClient dùng chung
src/server/auth/password.ts    băm / kiểm tra mật khẩu
src/server/auth/session.ts     tạo / xóa phiên, getCurrentUser
src/server/auth/register.ts    đăng ký / đăng nhập
src/server/languages.ts        danh sách + đề xuất + duyệt ngôn ngữ
src/server/content/visibility.ts  canView(content, viewer)
src/server/content/service.ts     tạo/sửa/xóa/lấy/liệt kê nội dung
src/server/moderation/filters.ts  các bộ lọc + moderate()
src/server/moderation/rateLimit.ts
src/server/moderation/reports.ts  báo cáo + hàng chờ + quyết định admin
src/i18n/vi.ts                 chuỗi giao diện
src/app/**                     trang, layout, server actions
src/components/**              thành phần giao diện
tests/**                       Vitest; tests/e2e/** Playwright
```

---

### Task 1: Khung dự án, cơ sở dữ liệu, kiểm thử

**Files:**
- Create: dự án Next.js + TS trong `/home/user/lingua` (`package.json`, `tsconfig.json`…), `docker-compose.yml`, `Dockerfile`, `.env.example`, `.gitignore`, `prisma/schema.prisma`, `src/server/db.ts`, `vitest.config.ts`, `tests/helpers/db.ts`, `tests/smoke.test.ts`

**Interfaces:**
- Produces: `prisma: PrismaClient` từ `src/server/db.ts`; `resetDb(): Promise<void>` từ `tests/helpers/db.ts` (xóa sạch mọi bảng, dùng giữa các test); lệnh `npm test` chạy Vitest với `DATABASE_URL` trỏ tới cơ sở dữ liệu test.

- [ ] **Step 1:** `git init` trong `/home/user/lingua`, tạo ứng dụng Next.js (TypeScript, App Router, `src/`), thêm Prisma, Vitest, Zod, `@node-rs/argon2`, `react-markdown`.
- [ ] **Step 2:** `docker-compose.yml` có dịch vụ `db` (PostgreSQL 16) với hai cơ sở dữ liệu `lingua` và `lingua_test`; `.env.example` có `DATABASE_URL`, `TEST_DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
- [ ] **Step 3:** Viết test `smoke.test.ts`: `it("kết nối được cơ sở dữ liệu")` gọi `prisma.$queryRaw\`select 1 as ok\`` và `expect(rows[0].ok).toBe(1)`.
- [ ] **Step 4:** Chạy `npm test` → Expected: FAIL (chưa có `db.ts`).
- [ ] **Step 5:** Cài `db.ts`, `resetDb`, cấu hình Vitest chạy tuần tự (`fileParallelism: false`) dùng `TEST_DATABASE_URL`; chạy `npx prisma migrate dev`. `npm test` → Expected: PASS.
- [ ] **Step 6:** Commit `"scaffold: next, prisma, vitest, docker db"`.

---

### Task 2: Mô hình dữ liệu

**Files:**
- Modify: `prisma/schema.prisma`
- Test: `tests/schema.test.ts`

**Interfaces:**
- Produces các model và enum (tên chính xác):
  - `User { id, email @unique (lưu chữ thường), passwordHash, displayName, role: Role(USER|ADMIN), status: UserStatus(ACTIVE|RESTRICTED|BANNED), createdAt }`
  - `Session { id, userId, tokenHash @unique, expiresAt }`
  - `Language { id, code @unique, name, status: LangStatus(APPROVED|PROPOSED), proposedById? }`
  - `Content { id (cuid), type: ContentType(POST|LESSON|VOCAB_SET), title, body (Markdown, mặc định ""), languageId, authorId, visibility: Visibility(PUBLIC|UNLISTED|PRIVATE), status: ContentStatus(PUBLISHED|PENDING_REVIEW|HIDDEN|REMOVED), createdAt, updatedAt }`
  - `VocabItem { id, contentId, position, term, meaning, pronunciation?, example? }`
  - `Report { id, contentId, reporterId, reason, createdAt, @@unique([contentId, reporterId]) }`

- [ ] **Step 1:** Test `"lưu và đọc lại Unicode nguyên vẹn"`: tạo User, Language, Content với `title = "日本語 العربية 🙂 ภาษาไทย"` → đọc lại, `expect(c.title).toBe(...)`.
- [ ] **Step 2:** Test `"không tạo được hai Report cùng (contentId, reporterId)"`: lần tạo thứ hai `rejects.toThrow()`.
- [ ] **Step 3:** Chạy → FAIL. Viết schema như trên, `prisma migrate dev`. Chạy → PASS.
- [ ] **Step 4:** Commit `"schema: users, content, vocab, reports"`.

---

### Task 3: Xác thực (đăng ký, đăng nhập, phiên)

**Files:**
- Create: `src/server/auth/password.ts`, `src/server/auth/session.ts`, `src/server/auth/register.ts`
- Test: `tests/auth.test.ts`

**Interfaces:**
- Consumes: `prisma`, `resetDb`.
- Produces:
  - `hashPassword(plain: string): Promise<string>`; `verifyPassword(hash: string, plain: string): Promise<boolean>`
  - `registerUser(input: {email: string; password: string; displayName: string}): Promise<User>` – ném `AuthError` (code `"EMAIL_TAKEN" | "INVALID_INPUT"`, thông báo tiếng Việt)
  - `login(email: string, password: string): Promise<{user: User; token: string}>` – ném `AuthError("INVALID_CREDENTIALS")` cùng một thông báo cho cả email sai và mật khẩu sai
  - `createSession(userId: string): Promise<string>` trả token; `getUserByToken(token: string): Promise<User | null>`; `destroySession(token: string): Promise<void>`; `getCurrentUser(): Promise<User | null>` đọc cookie `session` (httpOnly, sameSite lax)

- [ ] **Step 1:** Viết test (mỗi test một `it`):
  - `"đăng ký chuẩn hóa email về chữ thường và bỏ khoảng trắng"`: `" A@Ex.com "` → `user.email === "a@ex.com"`.
  - `"email trùng khác hoa/thường bị từ chối"` → `EMAIL_TAKEN`.
  - `"mật khẩu dưới 8 ký tự bị từ chối"` → `INVALID_INPUT`.
  - `"mật khẩu không lưu dạng thô"`: `passwordHash` không chứa mật khẩu và bắt đầu bằng `$argon2`.
  - `"đăng nhập sai email và sai mật khẩu cho cùng một thông báo"`.
  - `"phiên: token hợp lệ trả đúng user, sau destroySession trả null, phiên hết hạn trả null"`; bảng `Session` chỉ lưu `tokenHash` (sha256), không lưu token.
  - `"người dùng BANNED không đăng nhập được"`.
- [ ] **Step 2:** Chạy → FAIL. Cài từng hàm (Zod kiểm tra đầu vào; token 32 byte ngẫu nhiên; phiên 30 ngày). Chạy → PASS.
- [ ] **Step 3:** Commit `"auth: register, login, sessions"`.

---

### Task 4: Ngôn ngữ

**Files:**
- Create: `src/server/languages.ts`, `prisma/seed.ts`
- Test: `tests/languages.test.ts`

**Interfaces:**
- Consumes: `prisma`, `User`.
- Produces: `listLanguages(): Promise<Language[]>` (chỉ APPROVED, sắp xếp theo tên); `proposeLanguage(user: User, input: {code: string; name: string}): Promise<Language>` (status PROPOSED; trùng code → `LanguageError("DUPLICATE")`); `approveLanguage(admin: User, id: string): Promise<Language>` (không phải ADMIN → `ForbiddenError`); `seedLanguages()` thêm ≥ 12 ngôn ngữ phổ biến (en, ja, ko, zh, fr, de, es, ru, th, ar, it, pt, vi…), tên hiển thị tiếng Việt.

- [ ] **Step 1:** Test: `"ngôn ngữ đề xuất không xuất hiện trong listLanguages cho đến khi admin duyệt"`; `"người thường không duyệt được"`; `"mã trùng (khác hoa/thường) bị từ chối"`; `"seed chạy hai lần không tạo bản sao"`.
- [ ] **Step 2:** Chạy → FAIL → cài đặt → PASS.
- [ ] **Step 3:** `seed.ts` còn tạo tài khoản ADMIN từ `ADMIN_EMAIL`/`ADMIN_PASSWORD` nếu chưa có. Commit `"languages + seed"`.

---

### Task 5: Quyền xem nội dung và dịch vụ nội dung

**Files:**
- Create: `src/server/content/visibility.ts`, `src/server/content/service.ts`
- Test: `tests/content.test.ts`

**Interfaces:**
- Consumes: `prisma`, `User`, `moderate()` (Task 6 – trong task này dùng một stub `moderate` luôn trả `{decision: "PUBLISH"}` được thay ở Task 6).
- Produces:
  - `canView(content: Content, viewer: User | null, opts?: {direct: boolean}): boolean` – quy tắc: tác giả và ADMIN luôn xem được; còn lại chỉ khi `status === PUBLISHED` và (`PUBLIC`, hoặc `UNLISTED` với `opts.direct === true`).
  - `createContent(author: User, input: ContentInput): Promise<Content>` với `ContentInput = {type; title; body; languageId; visibility; vocabItems?: {term; meaning; pronunciation?; example?}[]}`; kiểm tra: tiêu đề (đã trim) không rỗng ≤ 150 ký tự; ngôn ngữ phải APPROVED; `VOCAB_SET` cần ≥ 1 từ; người dùng BANNED không đăng được. Lỗi là `ContentError(code, messageVi)`.
  - `updateContent(author: User, id: string, input: Partial<ContentInput>): Promise<Content>` (chỉ tác giả; đổi sang PUBLIC thì kiểm duyệt lại)
  - `deleteContent(user: User, id: string): Promise<void>` (tác giả hoặc ADMIN)
  - `getContent(id: string, viewer: User | null): Promise<Content & {vocabItems; author; language} | null>` trả `null` khi không được xem (để trang trả 404)
  - `listPublic(filter: {languageId?: string; type?: ContentType; cursor?: string; take?: number}): Promise<{items: Content[]; nextCursor: string | null}>` (chỉ PUBLIC + PUBLISHED)
  - `listMine(user: User, filter?: {type?: ContentType}): Promise<Content[]>` (mọi visibility/status)

- [ ] **Step 1:** Test cho `canView` (bảng quy tắc): người lạ không xem được PRIVATE; xem được UNLISTED chỉ khi `direct`; không xem được PENDING_REVIEW/HIDDEN/REMOVED; tác giả và admin xem được tất cả.
- [ ] **Step 2:** Test dịch vụ: `"UNLISTED không xuất hiện trong listPublic"`; `"getContent của PRIVATE với người khác trả null"`; `"tiêu đề toàn khoảng trắng bị từ chối"`; `"VOCAB_SET không có từ bị từ chối"`; `"nội dung Unicode đăng rồi lấy lại nguyên vẹn"`; `"người khác không sửa/xóa được bài của tôi, admin xóa được"`; `"phân trang listPublic: 25 bài, take 10 → trang 1 có 10 và nextCursor khác null, trang 3 có 5 và nextCursor null"`; `"ngôn ngữ PROPOSED không dùng để đăng được"`.
- [ ] **Step 3:** Chạy → FAIL → cài đặt → PASS.
- [ ] **Step 4:** Commit `"content service + visibility rules"`.

---

### Task 6: Chuỗi bộ lọc kiểm duyệt và giới hạn tốc độ

**Files:**
- Create: `src/server/moderation/filters.ts`, `src/server/moderation/rateLimit.ts`, `src/server/moderation/banned-words.ts`
- Modify: `src/server/content/service.ts` (thay stub bằng `moderate` thật)
- Test: `tests/moderation.test.ts`

**Interfaces:**
- Produces:
  - `type ModerationDecision = {decision: "PUBLISH"} | {decision: "HOLD"; reasons: string[]}`
  - `moderate(ctx: {author: User; title: string; body: string; vocabText: string; visibility: Visibility}): Promise<ModerationDecision>` – chạy chuỗi `Filter[]` (`type Filter = (ctx) => Promise<string | null>`, trả lý do hoặc `null`); chỉ áp dụng khi `visibility === "PUBLIC"`, nội dung PRIVATE/UNLISTED luôn PUBLISH.
  - Bộ lọc: `bannedWordsFilter` (so khớp không phân biệt hoa/thường, danh sách trong `banned-words.ts`); `linkFilter` (tài khoản < 24 giờ: bất kỳ link nào → HOLD; tài khoản cũ: > 3 link → HOLD); `duplicateFilter` (cùng nội dung chuẩn hóa đã được ai đó đăng PUBLIC trong 24 giờ → HOLD); `restrictedUserFilter` (user RESTRICTED → luôn HOLD).
  - `assertWithinRateLimit(user: User): Promise<void>` – ném `RateLimitError` (thông báo tiếng Việt); tài khoản < 24 giờ: tối đa 3 nội dung / giờ; còn lại 20 / giờ (đếm theo `Content.createdAt`).
  - `createContent`/`updateContent`: HOLD → `status = PENDING_REVIEW`; PUBLISH → `PUBLISHED`; gọi `assertWithinRateLimit` trước khi tạo.

- [ ] **Step 1:** Test: `"từ cấm bị giữ lại, không phân biệt hoa/thường"`; `"tài khoản mới đăng link → PENDING_REVIEW, tài khoản cũ đăng 1 link → PUBLISHED, đăng 4 link → PENDING_REVIEW"`; `"nội dung trùng lặp trong 24 giờ bị giữ"`; `"PRIVATE không bị lọc dù chứa từ cấm"`; `"tài khoản mới đăng bài thứ 4 trong một giờ → RateLimitError, tài khoản cũ đăng được đến 20"`; `"đổi PRIVATE → PUBLIC chạy lại kiểm duyệt"`; `"nội dung bị giữ không xuất hiện trong listPublic nhưng có trong listMine"`.
- [ ] **Step 2:** Chạy → FAIL → cài đặt → PASS. Danh sách từ cấm bắt đầu nhỏ (tiếng Việt + tiếng Anh thông dụng), nằm trong một file để sửa dễ.
- [ ] **Step 3:** Commit `"moderation: filter chain, rate limit"`.

---

### Task 7: Báo cáo và hàng chờ quản trị

**Files:**
- Create: `src/server/moderation/reports.ts`
- Test: `tests/reports.test.ts`

**Interfaces:**
- Consumes: `Content`, `User`, `canView`.
- Produces:
  - `reportContent(reporter: User, contentId: string, reason: string): Promise<void>` – tác giả báo cáo bài của mình → `ForbiddenError`; báo cáo lặp bởi cùng người không tăng số đếm; người không xem được nội dung thì không báo cáo được (`NotFoundError`); khi số người báo cáo khác nhau ≥ `REPORT_HIDE_THRESHOLD = 3` → `status = PENDING_REVIEW`.
  - `listReviewQueue(admin: User): Promise<(Content & {reports: Report[]; author: User})[]>` (PENDING_REVIEW, cũ nhất trước; không phải ADMIN → `ForbiddenError`)
  - `decide(admin: User, contentId: string, action: "APPROVE" | "REMOVE"): Promise<void>` (APPROVE → PUBLISHED và xóa báo cáo cũ; REMOVE → REMOVED)
  - `setUserStatus(admin: User, userId: string, status: UserStatus): Promise<void>`

- [ ] **Step 1:** Test: `"3 người khác nhau báo cáo → bài chuyển PENDING_REVIEW và biến khỏi listPublic"`; `"một người báo cáo 3 lần chỉ tính 1"`; `"tác giả không tự báo cáo"`; `"người thường không xem được hàng chờ"`; `"APPROVE đưa bài về PUBLISHED, REMOVE → REMOVED và tác giả vẫn thấy trong listMine"`; `"sau APPROVE, báo cáo cũ không ngay lập tức ẩn lại bài"`; `"khóa user → user đó không đăng được và không đăng nhập được"`.
- [ ] **Step 2:** Chạy → FAIL → cài đặt → PASS. Commit `"reports + admin review queue"`.

---

### Task 8: Hệ thống thiết kế và khung giao diện

**Files:**
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/i18n/vi.ts`, `src/components/ui/*` (Button, Input, Select, Card, Badge, EmptyState, Skeleton, Toast), `src/components/shell/{Header,Footer,MobileNav}.tsx`
- Test: `tests/e2e/shell.spec.ts` (Playwright)

**Interfaces:**
- Produces: bộ token thiết kế (màu, chữ, khoảng cách, bo góc, bóng) trong CSS variables; font hỗ trợ đầy đủ Latin + CJK + Ả Rập + Thái (font stack có dự phòng, ưu tiên tự lưu font cục bộ, không phụ thuộc CDN); các thành phần `ui/*` dùng chung; `t(key: keyof typeof vi): string` từ `i18n/vi.ts`.

- [ ] **Step 1:** Dùng skill **frontend-design** để chọn hướng thẩm mỹ rõ ràng (đề xuất: ấm, giống sổ tay học tập / báo giấy hiện đại, tránh giao diện "SaaS tím-gradient" mặc định) và ghi quyết định vào `docs/design-direction.md` (bảng màu, cặp font, quy tắc khoảng cách, 3 ví dụ thành phần).
- [ ] **Step 2:** Test Playwright: `"trang chủ không tràn ngang ở 375px"` (`document.documentElement.scrollWidth <= innerWidth`); `"tab được đến mọi liên kết trên header"`; `"văn bản Nhật/Ả Rập hiển thị không ra ô vuông"` (so sánh chiều rộng khối chữ khác 0 và ảnh chụp có điểm ảnh không đồng nhất).
- [ ] **Step 3:** Cài đặt token, layout, header (đăng nhập/đăng ký hoặc menu người dùng), menu di động, các thành phần UI; chạy `npx playwright test tests/e2e/shell.spec.ts` → PASS.
- [ ] **Step 4:** Chụp ảnh màn hình 375px và 1280px, xem lại bằng mắt, chỉnh cho đến khi đạt tiêu chí "đẹp" trong `design-direction.md`. Commit `"ui: design system and shell"`.

---

### Task 9: Trang đăng ký / đăng nhập / đăng xuất

**Files:**
- Create: `src/app/(auth)/dang-ky/page.tsx`, `src/app/(auth)/dang-nhap/page.tsx`, `src/app/(auth)/actions.ts`
- Test: `tests/e2e/auth.spec.ts`

**Interfaces:**
- Consumes: `registerUser`, `login`, `destroySession`, `ui/*`.
- Produces: server actions `registerAction(formData)`, `loginAction(formData)`, `logoutAction()`; sau đăng ký/đăng nhập chuyển về `/`.

- [ ] **Step 1:** Test E2E: đăng ký → thấy tên mình trên header; đăng xuất → thấy nút "Đăng nhập"; đăng ký email trùng → thấy thông báo lỗi tiếng Việt, không mất dữ liệu đã nhập; đăng nhập sai → thông báo chung.
- [ ] **Step 2:** Chạy → FAIL → cài đặt trang (kiểm tra phía máy chủ, hiện lỗi từng trường) → PASS. Commit `"ui: auth pages"`.

---

### Task 10: Trình soạn nội dung và trang xem nội dung

**Files:**
- Create: `src/app/viet/page.tsx` (tạo), `src/app/c/[id]/page.tsx` (xem), `src/app/c/[id]/sua/page.tsx` (sửa), `src/components/content/{Editor,VocabEditor,Markdown,ContentCard,ReportButton}.tsx`, `src/app/c/actions.ts`
- Test: `tests/e2e/content.spec.ts`, `tests/markdown.test.ts`

**Interfaces:**
- Consumes: `createContent`, `updateContent`, `deleteContent`, `getContent`, `reportContent`, `listLanguages`, `proposeLanguage`.
- Produces: `<Markdown source: string />` – render an toàn: không HTML thô, liên kết ngoài có `rel="nofollow noopener"` và `target="_blank"`, chặn giao thức `javascript:`.

- [ ] **Step 1:** `markdown.test.ts`: `<script>alert(1)</script>` không xuất hiện trong HTML render; `[x](javascript:alert(1))` không tạo `href` nguy hiểm; ảnh/link hợp lệ giữ nguyên; chữ Unicode giữ nguyên.
- [ ] **Step 2:** E2E: người dùng đăng nhập tạo một BÀI HỌC tiếng Nhật PUBLIC → trang `/c/<id>` hiện đúng tiêu đề và nội dung; tạo VOCAB_SET với 3 từ (thêm/xóa/sắp xếp dòng) → hiện bảng từ; mở PRIVATE bằng tài khoản khác → trang 404; mở UNLISTED bằng link khi chưa đăng nhập → thấy; bài bị giữ hiển thị nhãn "Đang chờ duyệt" cho tác giả; nút "Báo cáo" có mặt cho người không phải tác giả và có hộp thoại lý do.
- [ ] **Step 3:** Chạy → FAIL → cài đặt (soạn Markdown có xem trước, chọn loại/ngôn ngữ/hiển thị, form đề xuất ngôn ngữ mới) → PASS. Commit `"ui: editor and content pages"`.

---

### Task 11: Trang chủ, khám phá, kho cá nhân

**Files:**
- Create: `src/app/page.tsx`, `src/app/kham-pha/page.tsx`, `src/app/kho-cua-toi/page.tsx`, `src/app/nguoi-dung/[id]/page.tsx`
- Test: `tests/e2e/browse.spec.ts`

**Interfaces:**
- Consumes: `listPublic`, `listMine`, `ContentCard`, `listLanguages`.
- Produces: trang chủ có phần giới thiệu + nội dung mới nhất; `/kham-pha?ngon-ngu=&loai=&con-tro=` (lọc theo ngôn ngữ và loại, phân trang "Xem thêm"); `/kho-cua-toi` có tab theo loại và nhãn visibility/status.

- [ ] **Step 1:** E2E: lọc theo ngôn ngữ chỉ còn nội dung của ngôn ngữ đó; bài UNLISTED/PRIVATE/đang chờ duyệt không xuất hiện ở khám phá; kho của tôi hiện tất cả bài của tôi với nhãn đúng; trạng thái rỗng (người mới) có hướng dẫn và nút "Viết bài đầu tiên"; "Xem thêm" nạp thêm trang kế tiếp không lặp bài.
- [ ] **Step 2:** Chạy → FAIL → cài đặt → PASS. Commit `"ui: home, explore, library"`.

---

### Task 12: Trang quản trị

**Files:**
- Create: `src/app/quan-tri/page.tsx`, `src/app/quan-tri/{hang-cho,ngon-ngu,nguoi-dung}/page.tsx`, `src/app/quan-tri/actions.ts`
- Test: `tests/e2e/admin.spec.ts`

**Interfaces:**
- Consumes: `listReviewQueue`, `decide`, `approveLanguage`, `setUserStatus`.
- Produces: `/quan-tri/*` chỉ ADMIN vào được (người khác → 404); hàng chờ hiện nội dung, lý do giữ / các báo cáo, nút Duyệt / Gỡ; danh sách ngôn ngữ chờ duyệt; tìm người dùng và đổi trạng thái.

- [ ] **Step 1:** E2E: người thường mở `/quan-tri` → 404; admin duyệt bài đang chờ → bài xuất hiện ở khám phá; admin gỡ bài → biến khỏi khám phá, tác giả vẫn thấy nhãn "Đã gỡ"; admin duyệt ngôn ngữ đề xuất → xuất hiện trong ô chọn ngôn ngữ.
- [ ] **Step 2:** Chạy → FAIL → cài đặt → PASS. Commit `"ui: admin"`.

---

### Task 13: Đóng gói Docker và kiểm tra cuối

**Files:**
- Modify: `Dockerfile`, `docker-compose.yml`
- Create: `README.md`

**Interfaces:**
- Produces: `docker compose up --build` chạy cả ứng dụng và cơ sở dữ liệu, tự migrate + seed; README tiếng Việt (cách chạy, biến môi trường, tạo admin).

- [ ] **Step 1:** Hoàn thiện `Dockerfile` (build nhiều tầng, chạy `prisma migrate deploy` và seed khi khởi động) và dịch vụ `app` trong compose.
- [ ] **Step 2:** Chạy `docker compose up --build -d`, rồi `curl -sf http://localhost:3000/` → Expected: HTTP 200 và có chuỗi tiếng Việt của trang chủ.
- [ ] **Step 3:** Chạy toàn bộ `npm test` và `npx playwright test` → Expected: tất cả PASS. Nếu môi trường hiện tại không có Docker thì ghi rõ trong báo cáo là bước 2 chưa kiểm chứng được.
- [ ] **Step 4:** Commit `"docker packaging + readme"`.

---

## Tự rà soát

- **Độ phủ spec (giai đoạn 1):** tài khoản (T3, T9) · nhiều ngôn ngữ + đề xuất/duyệt (T4, T12) · bài viết/bài học/bộ từ vựng + kho cá nhân + 3 mức hiển thị (T2, T5, T10, T11) · kiểm duyệt tự động + giới hạn tốc độ (T6) · báo cáo + hàng chờ + quản trị (T7, T12) · UI đẹp, tiếng Việt, responsive (T8–T12) · Docker Compose (T13). Phần lớp / thi / xếp hạng thuộc giai đoạn 2–4.
- **Nhất quán kiểu:** `Content`, `ContentInput`, `moderate`, `canView`, `reportContent`, `decide` dùng cùng tên ở mọi task.
- **Review Focus → test:** (1) T2, T5 · (2) T5, T10 · (3) T5, T7 · (4) T10 · (5) T3 · (6) T7 · (7) T5.
