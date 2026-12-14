# Giai đoạn 2 – Học và thi: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người dùng ôn bộ từ vựng (thẻ ghi nhớ lặp lại ngắt quãng và luyện tập trắc nghiệm), tạo bộ đề thi, làm bài có tính giờ và nhận điểm chấm tự động.

**Architecture:** Mở rộng mô hình giai đoạn 1. Bộ đề thi là một loại `Content` mới (`EXAM`) nên tự có tác giả, ngôn ngữ, hiển thị, kiểm duyệt, báo cáo, kho cá nhân. Câu hỏi nằm ở bảng `Question`; mỗi lượt làm (`Attempt`) lưu **bản chụp câu hỏi** lúc bắt đầu để sửa đề sau đó không làm đổi kết quả cũ. Việc chấm điểm là hàm thuần (`grading.ts`) chạy hoàn toàn ở máy chủ; đáp án đúng không bao giờ gửi xuống trình duyệt trước khi nộp. Ôn từ vựng ghi tiến độ từng người (`VocabProgress`, thang Leitner) và một nhật ký sự kiện (`VocabReview`) để giai đoạn 4 tính điểm xếp hạng.

**Tech Stack:** như giai đoạn 1 (Next.js, Prisma/PostgreSQL, Zod, Vitest, Playwright). Không thêm thư viện mới.

**Spec:** `docs/superpowers/specs/2026-12-14-language-learning-platform-design.md` (mục 6: Bộ đề thi, Làm bài thi; mục 8: giai đoạn 2)

## Global Constraints

- Giao diện tiếng Việt, mọi chuỗi mới nằm trong `src/i18n/vi.ts` hoặc ngay trong component như giai đoạn 1; chữ học bằng bất kỳ ngôn ngữ nào phải hiển thị và **so khớp** đúng với Unicode.
- **UI phải đẹp**, theo `docs/design-direction.md` (giấy ngọc nhạt, mực xanh ngọc, bút dạ vàng, bóng đổ cứng, bo góc theo vai trò, không chữ in hoa nhãn, không mũi tên thêm vào nút). Mọi trang mới có trạng thái rỗng / đang tải / lỗi, dùng được ở 375px, focus nhìn thấy.
- Loại câu hỏi bản đầu: **trắc nghiệm một đáp án (`SINGLE`), nhiều đáp án (`MULTIPLE`), điền từ (`FILL`), đúng/sai (`TRUE_FALSE`)**, chấm tự động. Không có tự luận.
- Có thể đặt **thời gian làm bài**; có thể làm lại; xem đáp án sau khi nộp, **chủ đề có thể tắt** (`showAnswers`).
- Làm bài và ôn từ vựng chỉ khi `canView(content, user, { direct: true })` đúng; nội dung PRIVATE của người khác trả 404.
- Điểm xếp hạng (giai đoạn 4) chỉ tính lượt làm tốt nhất mỗi đề và **không** tính đề do chính mình tạo: giai đoạn này chỉ cần lưu đủ dữ liệu (`Attempt.late`, `Attempt.status`, `VocabReview`), không tính điểm xếp hạng.
- Không có: lớp học, giao bài, xếp hạng, thanh toán, tự luận, âm thanh, đảo thứ tự câu hỏi.
- Giới hạn: tối đa 100 câu một đề, 10 lựa chọn một câu, đề bài ≤ 1000 ký tự, thời gian 1 đến 300 phút.

## Review Focus

1. Đáp án đúng và lời giải **không** xuất hiện trong HTML hoặc dữ liệu trả về trước khi nộp bài (kể cả khi xem nguồn trang làm bài).
2. Nộp bài hai lần, hoặc nộp lượt làm của người khác: lần hai trả lại kết quả cũ không chấm lại; người khác bị từ chối.
3. Sửa hoặc xóa câu hỏi sau khi đã có lượt làm: điểm và nội dung kết quả cũ không đổi; đang làm dở mà đề bị sửa thì vẫn chấm theo bản chụp.
4. Hết giờ: nộp sau hạn (cộng 15 giây du di) vẫn được chấm nhưng bị đánh dấu `late`; đồng hồ máy khách sai không làm đổi hạn (hạn tính ở máy chủ).
5. Điền từ: khác dạng chuẩn Unicode (é dựng sẵn / tổ hợp), chữ rộng toàn góc, khoảng trắng thừa, hoa/thường vẫn đúng; nhưng khác dấu tiếng Việt ("ma" so với "mà") thì sai.
6. Đề không có câu nào, câu một đáp án không có đáp án đúng, câu nhiều đáp án chọn tất cả/không chọn nào hợp lệ nhưng danh sách đáp án đúng rỗng, câu điền từ không có đáp án nào: đều bị từ chối với thông báo tiếng Việt.
7. Luyện tập từ vựng với bộ chỉ có 1 hoặc 2 từ: không lỗi (ít lựa chọn nhiễu hơn; 1 từ thì báo cần thêm từ); bộ riêng tư của người khác: 404.

---

## Cấu trúc file

```
prisma/schema.prisma                      thêm EXAM, Question, Attempt, VocabProgress, VocabReview
src/server/exams/grading.ts               normalizeAnswer, gradeQuestion, gradeAttempt (hàm thuần)
src/server/exams/schema.ts                Zod: QuestionInput, ExamSettings, kiểm tra đề
src/server/exams/attempts.ts              startAttempt, getAttemptForTaking, submitAttempt, getAttemptResult, listMyAttempts
src/server/vocab/review.ts                nextReviewCards, recordReview (thẻ ghi nhớ)
src/server/vocab/practice.ts              buildPracticeRound, checkPracticeAnswer
src/server/content/service.ts             (sửa) hỗ trợ EXAM
src/server/moderation/filters.ts          (sửa) vocabText → extraText
src/components/exams/{QuestionEditor,ExamTaker,ResultView}.tsx
src/components/vocab/{Flashcards,PracticeQuiz}.tsx
src/app/thi/[attemptId]/page.tsx          làm bài
src/app/thi/[attemptId]/ket-qua/page.tsx  kết quả
src/app/c/[id]/on-tap/page.tsx            thẻ ghi nhớ
src/app/c/[id]/luyen-tap/page.tsx         luyện tập trắc nghiệm
src/app/thi/actions.ts, src/app/c/ontap-actions.ts
tests/**                                  Vitest; tests/e2e/** Playwright
```

---

### Task 1: Mô hình dữ liệu giai đoạn 2

**Files:**
- Modify: `prisma/schema.prisma`
- Test: `tests/schema2.test.ts`

**Interfaces:**
- Produces (tên chính xác):
  - `enum ContentType` thêm `EXAM`.
  - `Content` thêm `timeLimitSeconds Int?`, `showAnswers Boolean @default(true)`, quan hệ `questions Question[]`, `attempts Attempt[]`.
  - `enum QuestionKind { SINGLE MULTIPLE FILL TRUE_FALSE }`
  - `Question { id, contentId, position Int, kind QuestionKind, prompt String, choices String[], correct String[], explanation String?, points Int @default(1) }` với `onDelete: Cascade` theo `Content`. Quy ước `correct`: SINGLE/MULTIPLE là **chỉ số lựa chọn dạng chuỗi** (`"0"`, `"2"`); TRUE_FALSE là `["true"]` hoặc `["false"]`; FILL là danh sách đáp án chấp nhận.
  - `enum AttemptStatus { IN_PROGRESS SUBMITTED ABANDONED }`
  - `Attempt { id, contentId, userId, status AttemptStatus @default(IN_PROGRESS), startedAt DateTime @default(now()), deadlineAt DateTime?, submittedAt DateTime?, late Boolean @default(false), questions Json (bản chụp), answers Json?, result Json?, score Int?, maxScore Int?, @@index([userId, contentId]) }`
  - `VocabProgress { id, userId, vocabItemId, box Int @default(0), dueAt DateTime @default(now()), correctCount Int @default(0), lastReviewedAt DateTime?, @@unique([userId, vocabItemId]) }`
  - `VocabReview { id, userId, vocabItemId, kind: ReviewKind(CARD|QUIZ), correct Boolean, createdAt DateTime @default(now()), @@index([userId, createdAt]) }`
  - Xóa `Content` hoặc `User` kéo theo xóa `Question`, `Attempt`, `VocabProgress`, `VocabReview` liên quan (cascade).

- [ ] **Step 1: Write the failing test** `tests/schema2.test.ts`: `"lưu Question với choices/correct dạng mảng chuỗi Unicode"` (đáp án `["日本語", "mèo"]` đọc lại nguyên vẹn); `"không tạo được hai VocabProgress cùng (userId, vocabItemId)"`; `"xóa Content xóa luôn Question và Attempt"` (đếm bằng 0).
- [ ] **Step 2: Run test to verify it fails** — Run: `npm test -- tests/schema2.test.ts` — Expected: FAIL (model chưa có).
- [ ] **Step 3: Implement** schema như Interfaces; `npx prisma migrate dev --name phase2`; áp dụng lên cơ sở dữ liệu test: `DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ (49 test cũ + mới).
- [ ] **Step 5: Commit** `"schema: exams, attempts, vocab progress"`.

---

### Task 2: Chấm điểm (hàm thuần)

**Files:**
- Create: `src/server/exams/grading.ts`
- Test: `tests/grading.test.ts`

**Interfaces:**
- Produces:
  - `type SnapshotQuestion = { id: string; kind: QuestionKind; prompt: string; choices: string[]; correct: string[]; explanation: string | null; points: number }`
  - `type Answer = string[]` (SINGLE/MULTIPLE: chỉ số lựa chọn; TRUE_FALSE: `["true"]`/`["false"]`; FILL: `[chuỗi người dùng nhập]`)
  - `normalizeAnswer(s: string): string` — NFKC, bỏ khoảng trắng đầu cuối, gộp nhiều khoảng trắng, hạ chữ thường; **giữ nguyên dấu** (không bỏ dấu tiếng Việt).
  - `gradeQuestion(q: SnapshotQuestion, answer: Answer | undefined): { correct: boolean; earned: number }` — SINGLE: đúng khi chọn đúng một chỉ số trùng; MULTIPLE: đúng khi **tập** chọn bằng tập đáp án (được ăn hoặc mất cả điểm câu); TRUE_FALSE: so chuỗi; FILL: `normalizeAnswer(answer[0])` nằm trong `correct.map(normalizeAnswer)`; thiếu đáp án → sai, 0 điểm.
  - `gradeAttempt(questions: SnapshotQuestion[], answers: Record<string, Answer>): { score: number; maxScore: number; perQuestion: { questionId: string; correct: boolean; earned: number }[] }`

- [ ] **Step 1: Write the failing test** — mỗi dòng là một `it`: `"SINGLE đúng / sai / bỏ trống"`; `"MULTIPLE chỉ đúng khi tập chọn bằng đúng tập đáp án (chọn thiếu, thừa đều sai, thứ tự không quan trọng)"`; `"TRUE_FALSE"`; `"FILL: hoa/thường, khoảng trắng thừa, nhiều đáp án chấp nhận"`; `"FILL: é dựng sẵn bằng é tổ hợp là đúng"` (`"café"` so `"café"`); `"FILL: chữ rộng toàn góc 'ＡＢＣ' đúng với 'abc'"`; `"FILL: 'ma' sai khi đáp án là 'mà'"`; `"FILL tiếng Nhật 'ねこ' không khớp 'ネコ'"` (không tự quy đổi kana); `"gradeAttempt cộng điểm theo points từng câu, maxScore là tổng points"`; `"câu không có trong answers tính sai, không ném lỗi"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npm test -- tests/grading.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** các hàm trong `src/server/exams/grading.ts` đúng chữ ký trên (`String.prototype.normalize("NFKC")`, `toLocaleLowerCase("und")`).
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test -- tests/grading.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"exams: pure grading"`.

---

### Task 3: Bộ đề thi trong dịch vụ nội dung

**Files:**
- Create: `src/server/exams/schema.ts`
- Modify: `src/server/content/service.ts`, `src/server/moderation/filters.ts`
- Test: `tests/exam-content.test.ts`

**Interfaces:**
- Consumes: `createContent`, `updateContent`, `getContent`, `ContentInput` (giai đoạn 1); `moderate` (đổi `vocabText` thành `extraText` ở `ModerationCtx`; cập nhật nơi gọi).
- Produces:
  - `type QuestionInput = { kind: QuestionKind; prompt: string; choices?: string[]; correct: string[]; explanation?: string; points?: number }`
  - `validateQuestions(questions: QuestionInput[]): QuestionInput[]` (đã làm sạch: trim, bỏ lựa chọn rỗng; ném `ContentError("INVALID_QUESTION", thông báo tiếng Việt nêu số thứ tự câu)`); quy tắc: ≥ 1 và ≤ 100 câu; prompt không rỗng ≤ 1000; SINGLE cần 2–10 lựa chọn và đúng 1 chỉ số hợp lệ; MULTIPLE cần 2–10 lựa chọn và ≥ 1 chỉ số hợp lệ không trùng; TRUE_FALSE đúng 1 giá trị `"true"|"false"`; FILL cần ≥ 1 đáp án chấp nhận không rỗng; `points` mặc định 1, từ 1 đến 100.
  - `ContentInput` thêm `questions?: QuestionInput[]`, `timeLimitMinutes?: number | null` (1–300), `showAnswers?: boolean`.
  - `createContent` với `type: "EXAM"` bắt buộc có câu hỏi hợp lệ; lưu `timeLimitSeconds = minutes * 60`; kiểm duyệt dùng `extraText` = ghép prompt + lựa chọn + lời giải. `updateContent` với `patch.questions` thay toàn bộ câu hỏi trong một giao dịch.
  - `ContentFull` thêm `questions: Question[]` (sắp theo `position`); `getContent` trả kèm. **Lưu ý:** trang công khai của đề phải ẩn `correct`/`explanation` (xem Task 6); `getContent` giữ nguyên để tác giả sửa.

- [ ] **Step 1: Write the failing test** — `"đề hợp lệ lưu đủ câu và thứ tự, timeLimitSeconds = phút*60"`; `"đề không có câu nào bị từ chối"`; `"SINGLE không có đáp án đúng / chỉ số ngoài phạm vi / 1 lựa chọn bị từ chối, thông báo nêu số câu"`; `"MULTIPLE không có đáp án đúng bị từ chối"`; `"FILL không có đáp án chấp nhận bị từ chối"`; `"TRUE_FALSE giá trị lạ bị từ chối"`; `"101 câu bị từ chối"`; `"thời gian 0 hoặc 301 phút bị từ chối, null nghĩa là không giới hạn"`; `"sửa đề thay thế toàn bộ câu hỏi"`; `"từ cấm trong câu hỏi làm đề PUBLIC bị giữ chờ duyệt"`; `"đề Unicode (日本語, العربية) lưu và đọc lại nguyên vẹn"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npm test -- tests/exam-content.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `validateQuestions` bằng Zod trong `src/server/exams/schema.ts`; mở rộng `validate`, `createContent`, `updateContent`, `getContent` trong `service.ts`; đổi tên trường `vocabText` → `extraText` ở `filters.ts` và nơi gọi.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ (test kiểm duyệt cũ vẫn xanh sau khi đổi tên).
- [ ] **Step 5: Commit** `"exams: exam content type, validation"`.

---

### Task 4: Lượt làm bài

**Files:**
- Create: `src/server/exams/attempts.ts`
- Test: `tests/attempts.test.ts`

**Interfaces:**
- Consumes: `gradeAttempt`, `SnapshotQuestion`, `Answer` (Task 2); `canView`; `prisma`.
- Produces:
  - `type TakingQuestion = Omit<SnapshotQuestion, "correct" | "explanation">`
  - `type TakingView = { attemptId: string; examTitle: string; deadlineAt: Date | null; questions: TakingQuestion[]; savedAnswers: Record<string, Answer> }`
  - `type AttemptResult = { attemptId: string; examId: string; examTitle: string; score: number; maxScore: number; late: boolean; submittedAt: Date; showAnswers: boolean; items: { question: TakingQuestion; yourAnswer: Answer | undefined; correct: boolean; earned: number; correctAnswer?: string[]; explanation?: string | null }[] }` — `correctAnswer`/`explanation` chỉ có khi `showAnswers` bật.
  - `startAttempt(user: User, examId: string): Promise<{ attemptId: string }>` — `NotFoundError` nếu không xem được hoặc không phải EXAM; nếu đang có lượt `IN_PROGRESS` còn hạn (hoặc không giới hạn thời gian) thì **trả lại lượt đó**; lượt quá hạn + 15 giây du di thì đặt `ABANDONED` rồi tạo lượt mới; lượt mới chụp câu hỏi vào `Attempt.questions` và đặt `deadlineAt = now + timeLimitSeconds` (hoặc null).
  - `getAttemptForTaking(user: User, attemptId: string): Promise<TakingView>` — chỉ chủ lượt (`ForbiddenError` với người khác); lượt đã nộp → `ForbiddenError`; **không bao giờ** có `correct`/`explanation`.
  - `saveAnswers(user: User, attemptId: string, answers: Record<string, Answer>): Promise<void>` — lưu nháp (cho phép khi còn hạn + du di).
  - `submitAttempt(user: User, attemptId: string, answers: Record<string, Answer>): Promise<AttemptResult>` — chấm theo bản chụp; `late = now > deadlineAt + 15s`; **lần nộp thứ hai không chấm lại, trả kết quả đã lưu**; id câu không thuộc đề bị bỏ qua.
  - `getAttemptResult(user: User, attemptId: string): Promise<AttemptResult>` — chỉ chủ lượt, chỉ khi đã `SUBMITTED`.
  - `listMyAttempts(user: User, examId: string): Promise<{ attemptId: string; score: number; maxScore: number; submittedAt: Date; late: boolean }[]>` (mới nhất trước).

- [ ] **Step 1: Write the failing test** (mỗi dòng một `it`): `"startAttempt chụp câu hỏi; sửa đề sau đó không đổi bản chụp"`; `"startAttempt lần hai khi còn dở trả cùng attemptId"`; `"lượt quá hạn bị ABANDONED và tạo lượt mới"` (đưa `deadlineAt` về quá khứ 1 phút); `"startAttempt trên đề PRIVATE của người khác ném NotFoundError"`; `"getAttemptForTaking không chứa correct và explanation (JSON.stringify không có đáp án)"`; `"người khác xem / lưu / nộp lượt của tôi bị ForbiddenError"`; `"submitAttempt chấm đúng điểm theo bản chụp, kể cả khi đề đã bị sửa hoặc xóa câu"`; `"nộp hai lần: lần hai trả cùng điểm, không đổi submittedAt"`; `"nộp trong thời hạn: late=false; nộp sau hạn+15s: vẫn chấm, late=true; nộp trong 15s du di: late=false"`; `"đề tắt showAnswers: kết quả không có correctAnswer/explanation"`; `"đề bật showAnswers: có đáp án đúng và lời giải"`; `"id câu lạ trong answers bị bỏ qua"`; `"listMyAttempts chỉ liệt kê lượt đã nộp của tôi, mới nhất trước"`; `"tác giả làm đề của chính mình được và lượt vẫn được lưu"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npm test -- tests/attempts.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** các hàm đúng chữ ký; hạn tính bằng đồng hồ máy chủ; hằng `GRACE_MS = 15_000`; kết quả lưu vào `Attempt.result`/`score`/`maxScore`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"exams: attempts, snapshot, submit"`.

---

### Task 5: Ôn từ vựng: thẻ ghi nhớ và luyện tập

**Files:**
- Create: `src/server/vocab/review.ts`, `src/server/vocab/practice.ts`
- Test: `tests/vocab-review.test.ts`, `tests/vocab-practice.test.ts`

**Interfaces:**
- Consumes: `canView`, `prisma`, `VocabItem`.
- Produces (`review.ts`):
  - `const LEITNER_DAYS = [0, 1, 3, 7, 14, 30]` (ngày chờ theo hộp 0 đến 5).
  - `type Card = { vocabItemId: string; term: string; meaning: string; pronunciation: string | null; example: string | null; isNew: boolean }`
  - `nextReviewCards(user: User, setId: string, limit?: number): Promise<{ cards: Card[]; dueCount: number; newCount: number; totalCount: number }>` — thẻ **đến hạn** (`dueAt <= now`) trước, rồi thẻ chưa từng học, tối đa `limit` (mặc định 20); `NotFoundError` nếu bộ không xem được hoặc không phải `VOCAB_SET`.
  - `recordReview(user: User, vocabItemId: string, remembered: boolean, kind?: "CARD" | "QUIZ"): Promise<{ box: number; dueAt: Date }>` — nhớ: `box = min(box+1, 5)`, `dueAt = now + LEITNER_DAYS[box] ngày`, `correctCount+1`; quên: `box = 0`, `dueAt = now`; luôn thêm một dòng `VocabReview`; `NotFoundError` nếu người dùng không xem được bộ chứa từ đó.
- Produces (`practice.ts`):
  - `type PracticeQuestion = { vocabItemId: string; term: string; choices: string[] }` (`choices` là các **nghĩa**, đã xáo trộn, gồm nghĩa đúng và tối đa 3 nghĩa nhiễu lấy từ cùng bộ, không trùng nghĩa đúng).
  - `buildPracticeRound(user: User, setId: string, count?: number): Promise<PracticeQuestion[]>` — chọn ngẫu nhiên tối đa `count` (mặc định 10) từ; bộ < 2 từ ném `PracticeError("NOT_ENOUGH_WORDS", "Cần ít nhất 2 từ để luyện tập")`.
  - `checkPracticeAnswer(user: User, vocabItemId: string, chosenMeaning: string): Promise<{ correct: boolean; correctMeaning: string }>` — so chuỗi với `meaning` đúng, **ghi `VocabReview(kind=QUIZ)` và cập nhật tiến độ như `recordReview`**.

- [ ] **Step 1: Write the failing test** — `review`: `"thẻ chưa học đều là isNew, đếm đúng dueCount/newCount/totalCount"`; `"nhớ: box tăng, dueAt = now + LEITNER_DAYS[box] ngày; quá hộp 5 giữ 5"`; `"quên: box về 0 và dueAt = now"`; `"thẻ chưa đến hạn không xuất hiện; thẻ đến hạn xuất hiện trước thẻ mới"`; `"limit giới hạn số thẻ"`; `"mỗi lần ôn thêm một VocabReview"`; `"bộ PRIVATE của người khác: NotFoundError"`; `"tiến độ của mỗi người độc lập"`. `practice`: `"mỗi câu chứa nghĩa đúng, không trùng lặp, ≤ 4 lựa chọn"`; `"bộ 2 từ cho câu 2 lựa chọn, không lỗi"`; `"bộ 1 từ ném NOT_ENOUGH_WORDS"`; `"nghĩa trùng nhau giữa các từ không sinh lựa chọn trùng"`; `"checkPracticeAnswer đúng/sai và ghi VocabReview kind QUIZ"`; `"từ không xem được: NotFoundError"`; `"Unicode (猫/mèo) so khớp chính xác"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npm test -- tests/vocab-review.test.ts tests/vocab-practice.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** các hàm đúng chữ ký (cập nhật tiến độ bằng `upsert` theo `(userId, vocabItemId)`; xáo trộn Fisher–Yates).
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"vocab: leitner review and practice"`.

---

### Task 6: Trình soạn đề thi và trang đề thi

**Files:**
- Create: `src/components/exams/QuestionEditor.tsx`
- Modify: `src/components/content/Editor.tsx`, `src/app/c/actions.ts`, `src/app/c/[id]/page.tsx`, `src/app/c/[id]/sua/page.tsx`, `src/i18n/vi.ts`, `src/components/content/FilterBar.tsx`, `src/app/kham-pha/page.tsx`, `src/app/kho-cua-toi/page.tsx`, `src/app/viet/page.tsx`
- Test: `tests/e2e/exam-editor.spec.ts`

**Interfaces:**
- Consumes: `createContent`/`updateContent` (Task 3), `startAttempt`, `listMyAttempts` (Task 4), `Editor`, `ContentCard`, `Chips`.
- Produces:
  - `<QuestionEditor initial?: QuestionInput[] />` — cho thêm / xóa / chuyển lên-xuống câu; chọn loại câu; với SINGLE dùng nút chọn, MULTIPLE dùng ô tích, TRUE_FALSE hai nút, FILL danh sách đáp án chấp nhận; ô lời giải và điểm; serialize toàn bộ vào một trường ẩn `questions` (JSON) trong form. Nhãn truy cập: `Đề bài câu N`, `Lựa chọn M của câu N`, `Đáp án đúng của câu N`, nút `Thêm câu hỏi`, `Xóa câu N`.
  - `Editor` khi loại là `Bộ đề thi` hiện: ô `Thời gian làm bài (phút, để trống nếu không giới hạn)`, tích `Cho xem đáp án sau khi nộp`, và `QuestionEditor`.
  - `readInput` trong `actions.ts` đọc `questions` (JSON, `try/catch` → lỗi tiếng Việt), `timeLimitMinutes`, `showAnswers`.
  - Khóa `typeEXAM` ("Bộ đề thi") trong `vi.ts`; `EXAM` có trong ô chọn loại, `TYPE_OPTIONS`, và danh sách `TYPES` của khám phá / kho cá nhân.
  - Trang `/c/[id]` cho `EXAM`: hiện số câu, thời gian (hoặc "Không giới hạn"), nút **`Bắt đầu làm bài`** (đăng nhập mới có; khách thấy liên kết đăng nhập) gọi action `startExamAction(examId)` rồi chuyển tới `/thi/<attemptId>`; danh sách "Các lần làm của bạn" (điểm, ngày, nhãn "Nộp trễ") liên kết tới kết quả; **không** in `correct`/`explanation` ở bất cứ đâu trên trang này; tác giả thấy thêm nút Sửa (đã có) và xem đủ đáp án trong trang sửa.
  - Trang `/c/[id]` cho `VOCAB_SET` thêm hai nút: **`Học bằng thẻ`** (→ `/c/<id>/on-tap`) và **`Luyện tập`** (→ `/c/<id>/luyen-tap`), chỉ khi đăng nhập.

- [ ] **Step 1: Write the failing test** `tests/e2e/exam-editor.spec.ts`: `"tạo đề 3 câu (một đáp án, nhiều đáp án, điền từ) có giới hạn 10 phút → trang đề hiện 3 câu và 10 phút"`; `"đề thiếu đáp án đúng báo lỗi tiếng Việt nêu số câu và không mất dữ liệu đã nhập"`; `"nguồn HTML của trang /c/<id> không chứa đáp án đúng hay lời giải"` (tìm chuỗi lời giải duy nhất trong `page.content()`); `"sửa đề: đổi câu rồi lưu thấy thay đổi"`; `"khám phá lọc loại Bộ đề thi"`; `"bộ từ vựng có nút Học bằng thẻ và Luyện tập cho người đăng nhập"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/exam-editor.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** theo Interfaces, dùng `frontend-design` cho trình soạn câu hỏi (mỗi câu là một khối có viền và bóng cứng, thứ tự câu hiện bằng số thật vì đây là dãy có thứ tự); chụp ảnh 375px và 1280px, chỉnh đến khi đạt các tiêu chí trong `docs/design-direction.md`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test && npx playwright test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"ui: exam editor and exam page"`.

---

### Task 7: Làm bài và xem kết quả

**Files:**
- Create: `src/app/thi/[attemptId]/page.tsx`, `src/app/thi/[attemptId]/ket-qua/page.tsx`, `src/app/thi/actions.ts`, `src/components/exams/ExamTaker.tsx`, `src/components/exams/ResultView.tsx`
- Test: `tests/e2e/take-exam.spec.ts`

**Interfaces:**
- Consumes: `getAttemptForTaking`, `saveAnswers`, `submitAttempt`, `getAttemptResult` (Task 4).
- Produces:
  - `/thi/[attemptId]`: đăng nhập bắt buộc; không phải chủ lượt hoặc lượt đã nộp → 404 (đã nộp chuyển sang trang kết quả). `<ExamTaker view: TakingView />` (client): từng câu theo loại (nút chọn / ô tích / ô nhập / hai nút Đúng–Sai), **đồng hồ đếm ngược** dựa trên `deadlineAt` từ máy chủ (không dựa vào đồng hồ máy khách để quyết định hạn), cảnh báo khi còn 60 giây (`role="status"`), tự nộp khi hết giờ, lưu nháp 10 giây một lần và khi rời trang qua `saveAnswers`, thanh tiến độ "đã trả lời X/Y", nút `Nộp bài` có hộp xác nhận nếu còn câu bỏ trống.
  - Actions: `saveAnswersAction(attemptId, answers)`, `submitAttemptAction(attemptId, answers)` → chuyển tới `/thi/<id>/ket-qua`.
  - `/thi/[attemptId]/ket-qua`: `<ResultView result: AttemptResult />` — điểm lớn (số có ý nghĩa, ví dụ `7/10`), nhãn "Nộp trễ" nếu `late`, từng câu đúng/sai kèm đáp án của bạn; khi `showAnswers` thêm đáp án đúng và lời giải; nút `Làm lại` (→ `startExamAction`) và `Về bộ đề`. Chủ lượt mới xem được, người khác 404.

- [ ] **Step 1: Write the failing test** `tests/e2e/take-exam.spec.ts` (dựng đề bằng `prisma`/`createContent`, đăng nhập bằng `signIn`): `"làm đề 3 câu, nộp → điểm đúng và hiện đáp án + lời giải"`; `"đề tắt xem đáp án: kết quả không có đáp án đúng"`; `"trang làm bài không chứa đáp án đúng trong HTML"`; `"đồng hồ đếm ngược hiện và tự nộp khi hết giờ"` (đề 1 phút, đặt `deadlineAt` còn vài giây bằng `prisma`, chờ chuyển sang trang kết quả với nhãn Nộp trễ hoặc điểm theo đáp án đã nhập); `"đóng trang rồi mở lại: đáp án nháp vẫn còn"`; `"người khác mở /thi/<id> của tôi → 404; mở kết quả của tôi → 404"`; `"nộp rồi quay lại /thi/<id> → chuyển tới kết quả"`; `"Làm lại tạo lượt mới"`; `"còn câu trống: có hộp xác nhận trước khi nộp"`; `"điền từ tiếng Nhật và tiếng Việt có dấu chấm đúng theo quy tắc"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/take-exam.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** theo Interfaces; điểm nhấn thiết kế của giai đoạn này là **trang kết quả** (một con số lớn, đúng/sai dùng màu và biểu tượng chữ chứ không chỉ màu); chụp ảnh 375px và 1280px để chấm giao diện.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test && npx playwright test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"ui: take exam and results"`.

---

### Task 8: Thẻ ghi nhớ và luyện tập

**Files:**
- Create: `src/app/c/[id]/on-tap/page.tsx`, `src/app/c/[id]/luyen-tap/page.tsx`, `src/app/c/ontap-actions.ts`, `src/components/vocab/Flashcards.tsx`, `src/components/vocab/PracticeQuiz.tsx`
- Test: `tests/e2e/vocab-study.spec.ts`

**Interfaces:**
- Consumes: `nextReviewCards`, `recordReview`, `buildPracticeRound`, `checkPracticeAnswer` (Task 5).
- Produces:
  - Actions: `recordReviewAction(vocabItemId, remembered)`, `checkPracticeAnswerAction(vocabItemId, chosenMeaning)`.
  - `/c/[id]/on-tap`: đăng nhập bắt buộc, 404 nếu không xem được hoặc không phải bộ từ vựng. `<Flashcards cards dueCount newCount totalCount />`: thẻ lật bằng bấm hoặc phím Space (mặt trước là từ, mặt sau nghĩa + phiên âm + ví dụ; chuyển động lật chỉ khi người dùng bấm, tôn trọng `prefers-reduced-motion`), hai nút `Chưa nhớ` và `Đã nhớ` (phím 1 và 2), tiến độ "Thẻ X/Y", màn hình hoàn thành ("Hôm nay bạn đã ôn N thẻ" + nút `Ôn tiếp` nếu còn thẻ đến hạn + `Về bộ từ vựng`); trạng thái rỗng khi không còn thẻ đến hạn ("Hết thẻ cần ôn. Thẻ kế tiếp đến hạn sau …" không bắt buộc, chỉ cần lời mời quay lại).
  - `/c/[id]/luyen-tap`: `<PracticeQuiz questions />` mỗi câu hiện từ và 2–4 nghĩa; chọn xong hiện đúng/sai ngay (gọi `checkPracticeAnswerAction`), nút `Câu tiếp`, kết thúc hiện số câu đúng; bộ dưới 2 từ hiện trạng thái rỗng "Cần ít nhất 2 từ để luyện tập" kèm liên kết Sửa nếu là tác giả.

- [ ] **Step 1: Write the failing test** `tests/e2e/vocab-study.spec.ts`: `"lật thẻ bằng Space, bấm Đã nhớ → thẻ sau xuất hiện và VocabProgress.box tăng"`; `"bấm Chưa nhớ → box về 0"`; `"ôn hết thẻ → màn hình hoàn thành"`; `"mở lại ngay: thẻ đã nhớ không xuất hiện (chưa đến hạn)"`; `"luyện tập: chọn đáp án hiện đúng/sai và ghi VocabReview kind QUIZ"`; `"luyện tập bộ 1 từ hiện thông báo cần thêm từ"`; `"bộ PRIVATE của người khác → 404 ở cả hai trang"`; `"khách chuyển tới đăng nhập"`; `"hoạt động được ở 375px không tràn ngang"`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/vocab-study.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** theo Interfaces; thẻ ghi nhớ là điểm nhấn của task này: chữ học rất lớn (dùng `--step-3`), thẻ có bóng cứng như xấp thẻ giấy; chụp ảnh để chấm giao diện.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test && npx playwright test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"ui: flashcards and practice"`.

---

### Task 9: Hành trình trọn vẹn và hoàn thiện

**Files:**
- Modify: `README.md`
- Test: `tests/e2e/journey2.spec.ts`

**Interfaces:**
- Consumes: mọi thứ ở Task 1 đến 8.
- Produces: tài liệu README cập nhật (giai đoạn 2); không thêm API mới.

- [ ] **Step 1: Write the failing test** `tests/e2e/journey2.spec.ts`: một hành trình hai người dùng qua giao diện thật: A đăng ký, tạo bộ từ vựng và đề thi công khai; B đăng ký, vào Khám phá, ôn thẻ một bộ, luyện tập, làm đề, nộp, xem kết quả; A sửa đề (đổi đáp án đúng của một câu) → kết quả cũ của B **không đổi**; B làm lại và nhận điểm theo đề mới; A xóa đề → trang đề trả 404 và các kết quả liên quan không còn truy cập được (404).
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/journey2.spec.ts` — Expected: FAIL (hoặc PASS ngay nếu các task trước đã đủ; khi đó ghi nhận là test xác nhận, không cần mã mới).
- [ ] **Step 3: Implement** các sửa lỗi mà hành trình phát hiện (nếu có); cập nhật README: mô tả giai đoạn 2 và các lệnh kiểm thử.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test && npx playwright test` — Expected: PASS toàn bộ; ghi lại số test.
- [ ] **Step 5: Commit** `"journey: phase 2 end to end, readme"`.

---

## Tự rà soát

- **Độ phủ spec (giai đoạn 2):** bộ đề thi với bốn loại câu hỏi, chấm tự động, giới hạn thời gian, làm lại, xem đáp án có thể tắt (T1 đến T4, T6, T7) · làm bài và lưu mỗi lượt làm (T4, T7) · ôn từ vựng: thẻ ghi nhớ và luyện tập (T5, T8) · dữ liệu cho xếp hạng giai đoạn 4 (`Attempt.late/status`, `VocabReview`; T1, T4, T5) · kiểm duyệt đề thi (T3) · UI đẹp (T6 đến T8). Lớp học và giao bài thuộc giai đoạn 3; bảng xếp hạng thuộc giai đoạn 4.
- **Nhất quán kiểu:** `SnapshotQuestion`, `Answer`, `TakingView`, `AttemptResult`, `QuestionInput`, `Card`, `PracticeQuestion` định nghĩa ở task tạo ra chúng và dùng cùng tên ở các task sau; `vocabText` đổi thành `extraText` được nêu ở T3 và chỉ T3 đụng tới.
- **Review Focus → test:** (1) T4 `getAttemptForTaking không chứa correct`, T6 và T7 kiểm HTML · (2) T4 nộp hai lần / người khác · (3) T4 bản chụp, T9 hành trình · (4) T4 `late`, T7 hết giờ · (5) T2 chuẩn hóa Unicode, T7 · (6) T3 · (7) T5, T8.
- **Quyết định của người lập kế hoạch (cần ghi vào ledger khi thực thi, người dùng có thể đổi):** MULTIPLE chấm được hoặc mất cả điểm (không chấm một phần); nộp trễ vẫn được chấm nhưng đánh dấu `late` để giai đoạn 4 quyết định có tính điểm xếp hạng hay không; du di 15 giây; lượt bỏ dở quá hạn đặt `ABANDONED`; thang ôn tập Leitner 6 hộp (0, 1, 3, 7, 14, 30 ngày) với hai nút "Đã nhớ / Chưa nhớ"; luyện tập chỉ trắc nghiệm nghĩa; không đảo thứ tự câu hỏi; xóa bộ đề xóa luôn các lượt làm.
