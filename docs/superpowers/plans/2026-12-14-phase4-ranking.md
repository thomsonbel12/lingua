# Giai đoạn 4 – Xếp hạng và hoàn thiện: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bảng xếp hạng công bằng, khó cày điểm: toàn trang, theo ngôn ngữ, theo lớp; theo tuần và mọi thời gian. Điểm lấy từ kết quả bài thi và hoạt động ôn từ vựng.

**Architecture:** Không thêm bảng điểm: điểm **tính khi đọc** bằng một truy vấn SQL từ dữ liệu giai đoạn 2 (`Attempt`, `VocabReview`), nên khi nội dung bị gỡ, xóa hoặc người dùng bị khóa thì điểm biến mất theo, không cần đồng bộ. Luật tính điểm và chống gian lận nằm ở một chỗ (`ranking/rules.ts`) và được truyền vào truy vấn. Điểm bài thi dùng **bản chụp câu hỏi của lượt làm** (không phải đề hiện tại) nên sửa đề không đổi điểm.

**Tech Stack:** như các giai đoạn trước (Next.js, Prisma/PostgreSQL với `$queryRaw`, Vitest, Playwright). Không thêm thư viện mới.

**Spec:** `docs/superpowers/specs/2026-12-14-language-learning-platform-design.md` (mục 2 "Điều phải tránh": bảng xếp hạng bị cày điểm; mục 6 "Xếp hạng"; mục 8 giai đoạn 4; mục 10 "cách tính điểm cụ thể do người xây quyết")

## Global Constraints

- Điểm lấy từ **kết quả bài thi và hoạt động ôn từ vựng**.
- Chỉ **lượt làm tốt nhất của mỗi đề** được tính (làm lại nhiều lần không cộng dồn).
- **Không tính điểm khi làm đề do chính mình tạo.** Cùng nguyên tắc cho bộ từ vựng do chính mình tạo.
- Có bảng xếp hạng **toàn trang, theo ngôn ngữ, theo lớp**; **theo tuần và mọi thời gian**.
- Lượt làm `late` (nộp trễ), `IN_PROGRESS`, `ABANDONED` không tính điểm.
- Giao diện tiếng Việt; **UI phải đẹp**, theo `docs/design-direction.md`; mọi trang mới có trạng thái rỗng / đang tải / lỗi, dùng được ở 375px, thứ hạng truyền đạt bằng chữ (không chỉ màu hay huy chương).
- Không có: thanh toán thật, thưởng/huy hiệu, bảng xếp hạng thời gian thực (đẩy), xuất dữ liệu.
- Mốc thời gian theo giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7, không có giờ mùa hè): tuần bắt đầu **thứ Hai 00:00**, ngày bắt đầu 00:00.

## Luật điểm (quyết định của người lập kế hoạch, mục 10 của spec cho phép; người dùng có thể đổi)

Mọi hằng số nằm trong `RANKING` ở `src/server/ranking/rules.ts`.

- **Điểm một đề** = `round(score / maxScore × 5 × min(số câu trong bản chụp, 20))`, tối đa 100. Lấy từ lượt `SUBMITTED`, không `late`, `maxScore > 0` có tỉ lệ `score/maxScore` cao nhất của người đó trên đề đó (hòa: lượt nộp sớm hơn). Trong bảng **tuần**, chỉ xét các lượt nộp trong tuần.
- **Điểm từ vựng** = số bộ ba duy nhất `(người dùng, từ, ngày)` có phản hồi đúng (thẻ "Đã nhớ" hoặc trắc nghiệm đúng), tối đa **50 điểm mỗi người mỗi ngày**.
- **Tổng điểm** = điểm đề + điểm từ vựng. Người có 0 điểm không xuất hiện.
- Chỉ người `ACTIVE` xuất hiện (bị hạn chế hoặc bị khóa thì ẩn khỏi mọi bảng).
- Hạng kiểu thi đấu: cùng điểm cùng hạng (1, 2, 2, 4); thứ tự hiển thị trong cùng hạng theo tên rồi `id` để ổn định.
- **Chống cày điểm, chỉ áp cho bảng toàn trang và theo ngôn ngữ** (nơi tài khoản phụ có lợi): chỉ tính nội dung `PUBLIC`, `PUBLISHED`, không thuộc lớp (đề và bộ từ vựng trong lớp private không bao giờ đưa điểm lên bảng công khai); đề phải có **ít nhất 5 câu**; điểm đề từ cùng một tác giả cộng lại **tối đa 300 mỗi người** (chặn tự lập đề rồi cho tài khoản phụ làm).
- **Bảng theo lớp**: chỉ thành viên hiện tại của lớp; chỉ nội dung của lớp (tài liệu lớp và nội dung được giao cho lớp); không áp ngưỡng 5 câu và trần theo tác giả (chủ lớp do chính mình kiểm soát), nhưng vẫn áp luật bỏ đề tự tạo, lượt `late`, trần từ vựng hằng ngày.

## Review Focus

1. Đề hoặc bộ từ vựng do chính người dùng tạo không bao giờ cộng điểm cho họ; tài khoản phụ làm đề của tài khoản chính bị giới hạn bởi trần 300 điểm theo tác giả và ngưỡng 5 câu.
2. Lượt nộp trễ, đang làm dở, bỏ dở không tính; làm lại không cộng dồn; lượt làm sau khi sửa đề vẫn tính theo bản chụp (tác giả sửa đề còn 1 câu không làm đổi điểm cũ và không làm đề mất ngưỡng 5 câu của lượt cũ).
3. Nội dung bị gỡ, ẩn, chờ duyệt, xóa, hoặc đổi sang riêng tư: điểm biến khỏi bảng công khai; đề trong lớp private không đưa điểm lên bảng toàn trang hay theo ngôn ngữ.
4. Người bị khóa hoặc hạn chế, người 0 điểm không có trên bảng; cùng điểm thì cùng hạng, thứ tự ổn định giữa các lần tải.
5. Mốc tuần và ngày: lượt nộp 23:59:59 Chủ nhật tính vào tuần cũ, 00:00:00 thứ Hai tính vào tuần mới (giờ Việt Nam, bất kể múi giờ máy chủ); cày một từ nhiều lần trong ngày chỉ được một điểm, tối đa 50 mỗi ngày.
6. Bảng xếp hạng của lớp private không lộ tên thành viên cho người ngoài (404); thành viên bị xóa khỏi lớp biến khỏi bảng lớp ngay.
7. Hiệu năng: bảng toàn trang với hàng chục nghìn lượt làm và đánh giá từ vựng vẫn trả lời trong thời gian chấp nhận được (có chỉ mục), phân trang giới hạn 100 dòng.

---

## Cấu trúc file

```
prisma/schema.prisma                       (sửa) thêm chỉ mục cho Attempt và VocabReview
src/server/ranking/rules.ts                RANKING (hằng số), examPoints (hàm thuần)
src/server/ranking/period.ts               Period, weekStart, periodStart
src/server/ranking/leaderboard.ts          getLeaderboard (SQL), getClassLeaderboard, getRankSummary
src/app/xep-hang/page.tsx                  bảng toàn trang và theo ngôn ngữ
src/app/lop/[id]/xep-hang/page.tsx         bảng theo lớp
src/app/nguoi-dung/[id]/page.tsx           (sửa) tóm tắt điểm và hạng
src/components/ranking/{LeaderboardTable,Podium,PeriodTabs}.tsx
src/components/shell/{Header,MobileNav}.tsx, src/i18n/vi.ts   (sửa) mục "Xếp hạng"
tests/**                                   Vitest; tests/e2e/** Playwright
```

---

### Task 1: Luật điểm và mốc thời gian (hàm thuần)

**Files:**
- Create: `src/server/ranking/rules.ts`, `src/server/ranking/period.ts`
- Test: `tests/ranking-rules.test.ts`

**Interfaces:**
- Produces:
  - `RANKING = { MIN_QUESTIONS_PUBLIC: 5, QUESTION_WEIGHT: 5, MAX_WEIGHTED_QUESTIONS: 20, PER_AUTHOR_CAP: 300, VOCAB_DAILY_CAP: 50, TZ: "Asia/Ho_Chi_Minh" } as const`
  - `examPoints(score: number, maxScore: number, questionCount: number): number` — `round(score/maxScore × 5 × min(questionCount, 20))`; `0` khi `maxScore <= 0` hoặc `questionCount <= 0`; kết quả không âm và không vượt 100.
  - `type Period = "WEEK" | "ALL"`
  - `weekStart(now: Date): Date` — thời điểm 00:00 thứ Hai gần nhất (kể cả chính nó) theo UTC+7, trả về dạng `Date` (tức thời điểm UTC tương ứng).
  - `periodStart(period: Period, now: Date): Date | null` — `weekStart(now)` cho `WEEK`, `null` cho `ALL`.

- [ ] **Step 1: Write the failing test** `tests/ranking-rules.test.ts`: `examPoints(4, 4, 5)` là 25; `examPoints(2, 4, 20)` là 50; `examPoints(10, 10, 100)` là 100 (chặn ở 20 câu); `examPoints(1, 3, 6)` là 10 (làm tròn `1/3 × 30`); `examPoints(0, 4, 10)` là 0; `examPoints(3, 0, 10)` là 0; `examPoints(3, 4, 0)` là 0; `weekStart(new Date("2026-12-14T03:00:00+07:00"))` (thứ Hai) bằng `2026-12-14T00:00:00+07:00`; `weekStart(new Date("2026-12-13T23:59:59+07:00"))` (Chủ nhật) bằng `2026-12-07T00:00:00+07:00`; `weekStart(new Date("2026-12-16T12:00:00Z"))` bằng `2026-12-14T00:00:00+07:00`; `weekStart(new Date("2026-12-13T17:00:00Z"))` (00:00 thứ Hai giờ VN) bằng chính nó; `periodStart("ALL", new Date())` là `null`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/ranking-rules.test.ts` — Expected: FAIL (module chưa có).
- [ ] **Step 3: Implement** theo chữ ký trên; `weekStart` tính bằng số học trên mili giây dịch +7 giờ, không phụ thuộc múi giờ máy chủ.
- [ ] **Step 4: Run test to verify it passes** — Run: `npx vitest run tests/ranking-rules.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"ranking: scoring rules and week boundaries"`.

---

### Task 2: Bảng xếp hạng toàn trang và theo ngôn ngữ

**Files:**
- Create: `src/server/ranking/leaderboard.ts`
- Modify: `prisma/schema.prisma` (chỉ mục), migration `phase4`
- Test: `tests/leaderboard.test.ts`, `tests/helpers/ranking.ts`

**Interfaces:**
- Consumes: `RANKING`, `examPoints`, `Period`, `periodStart` (Task 1).
- Produces:
  - `type Scope = { kind: "GLOBAL" } | { kind: "LANGUAGE"; languageId: string } | { kind: "CLASS"; classId: string }` (nhánh `CLASS` do Task 3 hiện thực; Task này ném lỗi `Error("CLASS scope not implemented")` cho nhánh đó và Task 3 thay thế).
  - `type LeaderboardRow = { rank: number; userId: string; displayName: string; points: number; examPoints: number; vocabPoints: number }`
  - `type Leaderboard = { rows: LeaderboardRow[]; me: LeaderboardRow | null; total: number }` — `rows` là tối đa `limit` dòng đầu, `me` là dòng của người xem nếu họ có điểm (kể cả khi không nằm trong `rows`), `total` là số người có điểm.
  - `getLeaderboard(opts: { scope: Scope; period: Period; viewerId?: string | null; limit?: number; now?: Date }): Promise<Leaderboard>` — `limit` mặc định 50, tối đa 100, tối thiểu 1.
  - Chỉ mục: `Attempt @@index([contentId, status, submittedAt])`, `VocabReview @@index([vocabItemId])`.
  - Helper kiểm thử `tests/helpers/ranking.ts`: `mkUser(email, o?)`, `mkExam({ authorId, languageId, questionCount?, visibility?, status?, classId? })` tạo đề với số câu cho trước, `mkAttempt({ userId, examId, score, maxScore, questionCount?, late?, status?, submittedAt? })` chèn thẳng `Attempt` với `questions` là mảng có `questionCount` phần tử, `mkVocabSet({ authorId, languageId, words })`, `mkReview({ userId, vocabItemId, correct?, kind?, createdAt? })`.
  - Truy vấn: một câu `$queryRaw` (CTE) cho điểm đề (`DISTINCT ON (userId, contentId)` theo tỉ lệ giảm dần rồi `submittedAt` tăng dần; số câu lấy từ `jsonb_array_length(Attempt.questions)`), một CTE cho điểm từ vựng (khử trùng `(userId, vocabItemId, ngày giờ VN)` rồi `LEAST(đếm, 50)` mỗi người mỗi ngày), gộp, lọc `User.status = 'ACTIVE'` và tổng `> 0`, xếp hạng bằng `RANK()`; với phạm vi `GLOBAL` và `LANGUAGE`: nội dung `visibility = 'PUBLIC'`, `status = 'PUBLISHED'`, `classId IS NULL`, đề có `≥ MIN_QUESTIONS_PUBLIC` câu, trần `PER_AUTHOR_CAP` cho tổng điểm đề theo cặp `(người dùng, tác giả đề)`.

- [ ] **Step 1: Write the failing test** `tests/leaderboard.test.ts` (dùng `resetDb` và helper; mỗi test dựng dữ liệu riêng, `now` cố định):
  - Cơ bản: A làm đề 5 câu của C được 5/5 → 25 điểm; B làm 3/5 → 15; bảng xếp `[A:25 hạng 1, B:15 hạng 2]` và `rows[0].examPoints === 25`, `vocabPoints === 0`.
  - Lượt tốt nhất: A có hai lượt 2/5 và 5/5 trên cùng một đề → 25 (không cộng 35); hòa tỉ lệ chọn lượt sớm.
  - Không tính: lượt `late: true`, `status: "IN_PROGRESS"`, `status: "ABANDONED"`; đề tự tạo (tác giả làm đề của chính mình → không có trên bảng); đề 4 câu ở bảng toàn trang; đề `PRIVATE`, `UNLISTED`, `PENDING_REVIEW`, `HIDDEN`, `REMOVED`, đề thuộc lớp (`classId`) → không đưa điểm lên GLOBAL và LANGUAGE.
  - Bản chụp: tác giả sửa đề còn 1 câu sau khi A làm (A có lượt với 10 câu) → điểm của A không đổi; xóa đề → điểm biến mất.
  - Trần theo tác giả: một người làm 6 đề 5 câu 5/5 của cùng tác giả (mỗi đề 25) → 150, còn với 20 đề đầy điểm của cùng một tác giả → 300 chứ không phải 500; điểm từ tác giả khác vẫn cộng thêm.
  - Từ vựng: 3 phản hồi đúng trên 3 từ khác nhau cùng ngày → 3 điểm; cùng một từ đúng 5 lần trong ngày → 1 điểm; ngày hôm sau cộng thêm 1; phản hồi sai không tính; 60 từ khác nhau trong cùng một ngày → 50; bộ từ vựng do chính người dùng tạo không tính; bộ từ vựng thuộc lớp hoặc riêng tư không tính ở GLOBAL.
  - Tuần: lượt nộp `2026-12-13T23:59:59+07:00` không có trong bảng `WEEK` của `now = 2026-12-14T10:00+07:00` nhưng có trong `ALL`; lượt nộp `2026-12-14T00:00:00+07:00` có trong cả hai; phản hồi từ vựng lúc `2026-12-13T23:59:59+07:00` và `2026-12-14T00:00:01+07:00` cùng một từ đếm thành 2 ngày khác nhau ở `ALL` và chỉ 1 điểm ở `WEEK`.
  - Ngôn ngữ: `scope: LANGUAGE` chỉ gồm điểm từ đề và bộ từ vựng của ngôn ngữ đó.
  - Người dùng: `BANNED`, `RESTRICTED` và người 0 điểm vắng mặt; cùng điểm cùng hạng (hạng 1, 1, 3) và thứ tự theo tên rồi `id` ổn định qua hai lần gọi.
  - Phân trang: 60 người có điểm, `limit: 10` → 10 dòng, `total: 60`; `viewerId` là người hạng 55 → `me.rank === 55` và `rows` vẫn 10 dòng; người xem 0 điểm → `me: null`; `limit: 0` được nâng lên 1, `limit: 1000` bị chặn ở 100.
  - Nhất quán: với các cặp `(score, maxScore, questionCount)` mẫu, điểm đề do SQL tính bằng `examPoints(...)`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/leaderboard.test.ts` — Expected: FAIL (module chưa có).
- [ ] **Step 3: Implement** `getLeaderboard`, thêm chỉ mục vào schema, `npx prisma migrate dev --name phase4` cho `lingua`, rồi `DATABASE_URL=<lingua_test> npx prisma migrate deploy` cho `lingua_test`. Hằng số trong SQL lấy từ `RANKING` qua tham số, không viết cứng hai nơi.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"ranking: global and language leaderboards"`.

---

### Task 3: Bảng xếp hạng theo lớp

**Files:**
- Modify: `src/server/ranking/leaderboard.ts`
- Test: `tests/class-leaderboard.test.ts`

**Interfaces:**
- Consumes: `getLeaderboard`, `Scope` (Task 2), `getClassForViewer` (`src/server/classes/service.ts`).
- Produces:
  - Nhánh `Scope { kind: "CLASS" }` của `getLeaderboard`: chỉ thành viên hiện tại của lớp; chỉ nội dung của lớp (tài liệu có `classId` bằng lớp hoặc nội dung có `Assignment` của lớp); nội dung phải `PUBLISHED`; không áp ngưỡng 5 câu, không áp trần theo tác giả; vẫn áp bỏ đề tự tạo, lượt `late`, lượt tốt nhất mỗi đề, trần từ vựng hằng ngày.
  - `getClassLeaderboard(viewer: User | null, classId: string, period: Period, opts?: { limit?: number; now?: Date }): Promise<Leaderboard | null>` — `null` khi lớp không tồn tại hoặc người xem không xem được lớp (dùng đúng quy tắc của `getClassForViewer`: lớp private chỉ thành viên và ADMIN).

- [ ] **Step 1: Write the failing test** `tests/class-leaderboard.test.ts`: thành viên làm đề 2 câu (tài liệu của lớp) được 2/2 → 10 điểm (không bị ngưỡng 5 câu) và vào bảng lớp nhưng **không** vào bảng GLOBAL; 20 đề của cùng chủ lớp được giao, người làm hết đủ điểm → vượt 300 (không có trần); người không phải thành viên làm cùng đề công khai được giao → không có trên bảng lớp; thành viên bị xóa khỏi lớp biến khỏi bảng ngay; đề cá nhân PRIVATE của chủ lớp được giao → thành viên có điểm ở bảng lớp; bỏ giao → điểm biến mất; chủ lớp làm đề của chính mình → không có điểm; từ vựng của bộ được giao tính, trần 50 mỗi ngày vẫn áp; `getClassLeaderboard` lớp private: khách, người ngoài → `null`, thành viên, admin → bảng, lớp public: khách → bảng; lớp không tồn tại → `null`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/class-leaderboard.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** nhánh `CLASS` dùng chung phần CTE xếp hạng với hai phạm vi kia, chỉ thay phần điều kiện lọc nội dung và người dùng; thêm `getClassLeaderboard`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"ranking: class leaderboard"`.

---

### Task 4: Tóm tắt điểm và hạng của một người

**Files:**
- Modify: `src/server/ranking/leaderboard.ts`
- Test: `tests/rank-summary.test.ts`

**Interfaces:**
- Consumes: `getLeaderboard` (Task 2).
- Produces: `getRankSummary(userId: string, now?: Date): Promise<{ allTime: { points: number; rank: number | null }; week: { points: number; rank: number | null } }>` — theo phạm vi `GLOBAL`; `rank: null` và `points: 0` khi chưa có điểm hoặc người dùng không `ACTIVE`.

- [ ] **Step 1: Write the failing test** `tests/rank-summary.test.ts`: người có 25 điểm tuần trước và 10 điểm tuần này → `allTime.points === 35`, `week.points === 10`, hạng đúng so với hai người khác; người mới chưa làm gì → `{ points: 0, rank: null }` cho cả hai; người bị khóa → `rank: null`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/rank-summary.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `getRankSummary` bằng hai lần gọi `getLeaderboard({ scope: GLOBAL, period, viewerId: userId, limit: 1 })` và đọc `me`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `"ranking: per-user rank summary"`.

---

### Task 5: Trang Xếp hạng toàn trang

**Files:**
- Create: `src/app/xep-hang/page.tsx`, `src/components/ranking/{LeaderboardTable,Podium,PeriodTabs}.tsx`
- Modify: `src/components/shell/Header.tsx`, `src/components/shell/MobileNav.tsx`, `src/i18n/vi.ts` (`navRanking: "Xếp hạng"`), `src/app/globals.css`, `tests/e2e/helpers.ts`
- Test: `tests/e2e/ranking.spec.ts`

**Interfaces:**
- Consumes: `getLeaderboard` (Task 2), `listLanguages`, `Chips` và `href` (`src/components/content/FilterBar.tsx`).
- Produces:
  - Trang `/xep-hang` với tham số `?ky=tuan|moi-luc` (mặc định `tuan`) và `?ngon-ngu=<mã>`; ngôn ngữ lạ → trạng thái rỗng, không phải toàn bộ bảng.
  - `LeaderboardTable({ rows, me, total, makeProfileHref })`: bảng có tiêu đề cột (`scope="col"`), cột Hạng, Người học, Điểm (kèm "đề x · từ vựng y" ở màn hình rộng); tên là liên kết `/nguoi-dung/<id>`; dòng của người xem được tô và có chữ "Bạn"; nếu `me` không nằm trong `rows` hiện dòng riêng "Hạng của bạn" bên dưới bảng.
  - `Podium({ rows })`: ba hạng đầu dạng bục, hạng ghi bằng chữ "Hạng 1/2/3"; chỉ hiện khi có từ 3 người.
  - `PeriodTabs({ current, make })`: hai tab "Tuần này" và "Mọi thời gian" (`aria-current`).
  - Mục "Xếp hạng" trên thanh điều hướng và menu điện thoại.
  - Giải thích luật điểm ngắn (khung có thể mở "Điểm được tính thế nào?") liệt kê: lượt làm tốt nhất mỗi đề, không tính đề tự tạo, đề từ 5 câu, tối đa 50 điểm từ vựng mỗi ngày.
  - Helper e2e `makeRanked(...)` hoặc dùng helper hiện có để dựng dữ liệu điểm bằng `Attempt` chèn thẳng.

- [ ] **Step 1: Write the failing test** `tests/e2e/ranking.spec.ts`: dựng 4 người với điểm khác nhau → trang `/xep-hang?ky=moi-luc` hiện đủ thứ tự, ba hạng đầu có chữ "Hạng 1/2/3"; người đăng nhập ở hạng 4 thấy dòng "Bạn" được tô; chuyển tab "Tuần này" chỉ còn người có hoạt động trong tuần; chọn ngôn ngữ lọc đúng; ngôn ngữ không tồn tại → "Chưa có ai trên bảng"; khách xem được bảng; bảng rỗng có trạng thái rỗng thân thiện; khung "Điểm được tính thế nào?" mở ra thấy luật; người bị khóa không có trên bảng; không tràn ngang ở 375px; liên kết tên dẫn tới trang cá nhân.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/ranking.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** trang và component theo `docs/design-direction.md` (bục hạng dùng bóng đổ cứng và bút dạ vàng cho hạng 1, số hạng lớn trong phông tiêu đề); dùng `force-dynamic`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npx tsc --noEmit && npx playwright test tests/e2e/ranking.spec.ts` — Expected: PASS. Chụp ảnh ở 375px và 1280px để tự đánh giá giao diện.
- [ ] **Step 5: Commit** `"ui: global leaderboard"`.

---

### Task 6: Xếp hạng trong lớp và trên trang cá nhân

**Files:**
- Create: `src/app/lop/[id]/xep-hang/page.tsx`
- Modify: `src/app/lop/[id]/page.tsx` (liên kết "Xếp hạng của lớp"), `src/app/nguoi-dung/[id]/page.tsx`, `src/app/globals.css`
- Test: `tests/e2e/ranking-class.spec.ts`

**Interfaces:**
- Consumes: `getClassLeaderboard` (Task 3), `getRankSummary` (Task 4), `LeaderboardTable`, `Podium`, `PeriodTabs` (Task 5), `getClassForViewer`.
- Produces:
  - `/lop/<id>/xep-hang` (cùng `?ky=`): bảng của lớp; người không xem được lớp private nhận 404 chuẩn của trang; lớp public khách xem được.
  - Trang `/nguoi-dung/<id>` thêm khối "Điểm học tập": tổng điểm và hạng mọi thời gian, điểm và hạng tuần này; nếu chưa có điểm hiện "Chưa có điểm. Làm một bộ đề của người khác để bắt đầu." (người khác thấy "Chưa có điểm").
  - Trang lớp có liên kết "Xếp hạng của lớp" cho người xem được lớp.

- [ ] **Step 1: Write the failing test** `tests/e2e/ranking-class.spec.ts`: bảng lớp private: thành viên thấy bảng chỉ gồm thành viên và chỉ điểm từ nội dung của lớp; khách và người ngoài mở `/lop/<id>/xep-hang` → "Không tìm thấy trang này" và không có tên thành viên nào trong HTML; sau khi chủ lớp xóa một thành viên, người đó biến khỏi bảng; lớp public khách xem được; trang `/nguoi-dung/<id>` hiện điểm và hạng đúng cho người có điểm, hiện thông điệp rỗng cho người chưa có; chủ lớp không có điểm từ đề do chính mình tạo; không tràn ngang ở 375px.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/ranking-class.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** trang lớp, khối điểm ở trang cá nhân và liên kết từ trang lớp.
- [ ] **Step 4: Run test to verify it passes** — Run: `npx tsc --noEmit && npx playwright test tests/e2e/ranking-class.spec.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"ui: class ranking and profile points"`.

---

### Task 7: Hiệu năng và độ bền

**Files:**
- Create: `tests/ranking-perf.test.ts`
- Modify: `src/server/ranking/leaderboard.ts` và `prisma/schema.prisma` chỉ khi phép đo cho thấy cần
- Test: `tests/ranking-perf.test.ts`

**Interfaces:**
- Consumes: `getLeaderboard` (Task 2, 3).
- Produces: bằng chứng hiệu năng bằng một kiểm thử; không thêm API.

- [ ] **Step 1: Write the failing test** `tests/ranking-perf.test.ts` (đặt `testTimeout` 120 giây): chèn bằng `INSERT … SELECT generate_series` khoảng 2.000 người dùng, 1.000 đề công khai 10 câu của 50 tác giả, 40.000 lượt `SUBMITTED` (mỗi lượt có bản chụp `questions` 10 phần tử), 1.000 bộ từ vựng và 80.000 phản hồi từ vựng trải trên 60 ngày; đo `getLeaderboard({ scope: GLOBAL, period: "ALL", viewerId, limit: 50 })` và bản `WEEK`, `LANGUAGE`, cùng bảng của một lớp 500 thành viên; mỗi lần gọi phải dưới **1.500 ms** (đo lần gọi thứ hai sau khi khởi động); kiểm `rows.length <= 50`, `rank` tăng dần và `total` đúng số người có điểm. In ra thời gian từng truy vấn.
- [ ] **Step 2: Run test to verify it fails or measures** — Run: `npx vitest run tests/ranking-perf.test.ts` — Expected: nếu một truy vấn chậm hơn ngưỡng thì FAIL (khi đó xem `EXPLAIN ANALYZE`, thêm chỉ mục hoặc viết lại CTE cho đến khi đạt); nếu đã PASS ngay, ghi nhận là test xác nhận và ghi thời gian đo được vào sổ ghi chép.
- [ ] **Step 3: Implement** các tối ưu mà phép đo đòi hỏi (chỉ mục bổ sung bằng một migration mới, hoặc lọc sớm theo khoảng thời gian trước khi `DISTINCT ON`); không thêm bộ đệm trừ khi không còn cách nào khác (bộ đệm làm điểm cũ đi và phức tạp hóa kiểm thử).
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ; ghi thời gian chạy của test hiệu năng.
- [ ] **Step 5: Commit** `"perf: leaderboard benchmarks and indexes"`.

---

### Task 8: Hành trình trọn vẹn và hoàn thiện

**Files:**
- Modify: `README.md`
- Test: `tests/e2e/journey4.spec.ts`

**Interfaces:**
- Consumes: mọi thứ ở Task 1 đến 7.
- Produces: README cập nhật (giai đoạn 4); không thêm API mới.

- [ ] **Step 1: Write the failing test** `tests/e2e/journey4.spec.ts`: ba người qua giao diện thật. Cô Lan đăng một bộ đề công khai 5 câu và một bộ từ vựng; Minh và Hoa đăng ký, Minh làm đề đạt 5/5 và ôn từ vựng, Hoa làm đề đạt 3/5 → `/xep-hang?ky=moi-luc` có Minh hạng 1 trên Hoa với điểm đúng, cô Lan (tác giả, không làm bài của người khác) không có trên bảng; Minh làm đề của chính mình tạo (tạo thêm một đề 5 câu rồi tự làm đạt tối đa) → điểm của Minh không đổi; Hoa làm lại đề đạt 5/5 → Hoa lên điểm bằng Minh phần đề và cùng hạng nếu cùng tổng; cô Lan sửa đề còn 1 câu → điểm cũ của Minh và Hoa không đổi; quản trị viên gỡ đề → điểm từ đề đó biến khỏi bảng; trang `/nguoi-dung/<id>` của Minh hiện điểm và hạng khớp bảng.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/journey4.spec.ts` — Expected: FAIL (hoặc PASS ngay nếu các task trước đã đủ; khi đó ghi nhận là test xác nhận, không cần mã mới).
- [ ] **Step 3: Implement** các sửa lỗi mà hành trình phát hiện (nếu có); cập nhật README: mô tả giai đoạn 4, luật điểm (bảng tóm tắt các hằng số trong `RANKING`) và lệnh kiểm thử.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test && npx playwright test` — Expected: PASS toàn bộ; ghi lại số test.
- [ ] **Step 5: Commit** `"journey: phase 4 end to end, readme"`.

---

## Tự rà soát

- **Độ phủ spec (giai đoạn 4):** điểm từ bài thi và ôn từ vựng (T1, T2) · chỉ lượt tốt nhất mỗi đề (T2) · không tính đề tự tạo (T2, T3) · bảng toàn trang, theo ngôn ngữ, theo lớp (T2, T3, T5, T6) · tuần và mọi thời gian (T1, T2, T5) · chống "cày điểm" (T2: ngưỡng 5 câu, trần theo tác giả, trần từ vựng, loại lớp private khỏi bảng công khai) · xếp hạng không lộ lớp private (T3, T6) · UI đẹp (T5, T6) · hiệu năng (T7) · dữ liệu chừa sẵn ở giai đoạn 2 (`Attempt.late/status`, `VocabReview`) được dùng đúng mục đích.
- **Nhất quán kiểu:** `RANKING`, `examPoints`, `Period`, `weekStart` (T1) · `Scope`, `LeaderboardRow`, `Leaderboard`, `getLeaderboard` (T2) · `getClassLeaderboard` (T3) · `getRankSummary` (T4) dùng cùng tên ở các task sau; nhánh `CLASS` của `Scope` được khai báo ở T2 và hiện thực ở T3.
- **Review Focus → test:** (1) T2, T3, T8 · (2) T2, T8 · (3) T2, T3, T8 · (4) T2, T5 · (5) T1, T2 · (6) T3, T6 · (7) T7.
- **Quyết định của người lập kế hoạch (cần ghi vào ledger khi thực thi, người dùng có thể đổi):** công thức điểm đề `round(tỉ lệ × 5 × min(số câu, 20))` (tối đa 100); điểm từ vựng 1 điểm mỗi `(từ, ngày)` đúng, tối đa 50 mỗi ngày; chỉ nội dung công khai và không thuộc lớp mới đưa điểm lên bảng toàn trang và theo ngôn ngữ; ngưỡng 5 câu và trần 300 theo tác giả chỉ áp cho bảng công khai; bảng lớp không áp hai ngưỡng đó; người bị khóa hoặc bị hạn chế ẩn khỏi mọi bảng; điểm tính khi đọc (không lưu) để gỡ nội dung hay khóa người dùng có hiệu lực ngay; không có bộ đệm; không có tùy chọn "ẩn tôi khỏi bảng xếp hạng" (tên hiển thị vốn đã công khai trên bài đăng), có thể thêm sau; không đổi giao diện sáng/tối (spec mục 9 chỉ làm một giao diện).
