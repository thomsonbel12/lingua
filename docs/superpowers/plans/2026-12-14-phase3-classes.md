# Giai đoạn 3 – Lớp học: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ai cũng tạo được lớp học public; lớp private chỉ tạo được khi tài khoản có cờ gói và chỉ vào bằng link mời. Chủ lớp đăng tài liệu riêng của lớp, giao bộ đề / bộ từ vựng cho lớp và xem kết quả từng thành viên.

**Architecture:** Thêm `Classroom`, `ClassMember`, `Assignment`. Tài liệu của lớp là `Content` bình thường có `classId` và mức hiển thị mới `CLASS`; mức này **không bao giờ** qua được hàm `canView` đồng bộ cũ (mặc định từ chối), nên chỗ nào quên cập nhật thì thiếu quyền chứ không rò rỉ. Quyền xem nội dung mọi nơi chuyển sang một hàm bất đồng bộ duy nhất `canAccessContent` (tính cả lớp và bài được giao). Lớp private không hiện ở bất kỳ danh sách hay tìm kiếm nào, người ngoài lớp luôn nhận 404.

**Tech Stack:** như giai đoạn 1 và 2 (Next.js, Prisma/PostgreSQL, Zod, Vitest, Playwright). Không thêm thư viện mới (mã mời dùng `node:crypto`).

**Spec:** `docs/superpowers/specs/2026-12-14-language-learning-platform-design.md` (mục 2 "Điều phải tránh", mục 6 "Lớp học", mục 7 điểm 4, mục 8 giai đoạn 3, mục 9 gói hết hạn)

## Global Constraints

- Giao diện tiếng Việt; chữ học bằng mọi ngôn ngữ hiển thị đúng. Từ "gói" thay cho "thanh toán" trong giao diện; không có thanh toán thật, quản trị viên bật/tắt cờ `canCreatePrivateClass` bằng tay.
- **UI phải đẹp**, theo `docs/design-direction.md` (giấy ngọc nhạt, mực xanh ngọc, bút dạ vàng, bóng đổ cứng, không chữ in hoa nhãn). Mọi trang mới có trạng thái rỗng / đang tải / lỗi, dùng được ở 375px, focus nhìn thấy.
- Lớp **public**: ai cũng xem và tham gia được, tài liệu lớp thấy được cho mọi người (cả khách). Lớp **private**: chỉ thành viên thấy; vào bằng link mời chứa mã ngẫu nhiên khó đoán; chủ lớp tạo lại mã (link cũ vô hiệu) hoặc xóa thành viên.
- **Tạo lớp private cần cờ gói; tạo lớp public miễn phí.** Gói hết hạn (cờ tắt): lớp private đã tạo giữ nguyên và vẫn dùng bình thường, chỉ không tạo thêm lớp private mới.
- Chủ lớp đăng tài liệu và giao bài; thành viên chỉ học và làm bài. Chủ lớp thấy kết quả của các thành viên; thành viên không thấy kết quả của nhau.
- Kiểm duyệt: tài liệu và tên/mô tả của lớp public đi qua bộ lọc như nội dung public; **lớp private không quét chủ động**, chỉ xử lý khi có báo cáo (tài liệu lớp vẫn báo cáo được).
- Mã mời: 16 byte ngẫu nhiên, mã hóa `base64url` (22 ký tự). Mở link mời **không** tự tham gia (chỉ nút bấm gửi POST mới tham gia).
- Giới hạn: tên lớp 1 đến 80 ký tự, mô tả ≤ 1000 ký tự, mỗi người sở hữu tối đa 10 lớp, tên lớp không chứa link (lớp public).
- Không có: xếp hạng, thanh toán thật, thông báo, bình luận, nhắn tin trong lớp, thành viên đăng tài liệu.

## Review Focus

1. Nội dung lớp private **không rò** qua bất kỳ đường nào với người ngoài lớp (khách, người dùng khác): `/c/<id>`, ôn thẻ, luyện tập, bắt đầu làm đề, trang làm bài và kết quả, báo cáo, Khám phá, trang cá nhân tác giả, tìm kiếm. Người ngoài nhận 404 như thể không tồn tại.
2. Thành viên bị xóa hoặc tự rời lớp mất quyền ngay, **kể cả** xem lại kết quả cũ của đề trong lớp; mã mời cũ sau khi tạo lại không còn vào được; mã sai và mã hết hiệu lực hiện cùng một thông báo.
3. Mở link mời (GET, kể cả trình duyệt tải trước) không làm ai vào lớp; hai lần bấm tham gia cùng lúc không tạo trùng thành viên và không lỗi.
4. Cờ gói: đọc lại từ cơ sở dữ liệu khi tạo lớp (không tin đối tượng người dùng cũ); tắt cờ không phá lớp private đã có; người bị khóa không tạo hay tham gia lớp.
5. Chủ lớp không rời lớp mình và không bị xóa khỏi lớp; xóa lớp xóa luôn tài liệu, bài giao, lượt làm liên quan; xóa tài liệu đang được giao thì bài giao biến mất.
6. Chỉnh form để giả mạo (đổi `visibility` thành PUBLIC cho tài liệu lớp, gửi `classId` của lớp người khác, giao nội dung PRIVATE của người khác hoặc nội dung chưa duyệt) bị từ chối.

---

## Cấu trúc file

```
prisma/schema.prisma                         thêm Classroom, ClassMember, Assignment, Content.classId, Visibility.CLASS, User.canCreatePrivateClass
src/server/classes/access.ts                 getClassRole, canAccessContent, assertCanAccessContent
src/server/classes/service.ts                tạo/sửa/xóa lớp, tham gia, rời, mời, xóa thành viên, liệt kê
src/server/classes/assignments.ts            assignContent, unassign, listAssignments, getAssignmentResults
src/server/content/service.ts                (sửa) classId, tài liệu lớp
src/server/vocab/{review,practice}.ts, src/server/exams/attempts.ts, src/server/moderation/reports.ts   (sửa) dùng canAccessContent
src/app/lop/page.tsx                         danh sách lớp public + lớp của tôi
src/app/lop/tao/page.tsx                     tạo lớp
src/app/lop/[id]/page.tsx                    trang lớp: tài liệu, bài được giao, tham gia/rời
src/app/lop/[id]/quan-ly/page.tsx            chủ lớp: sửa, link mời, thành viên, xóa lớp
src/app/lop/[id]/ket-qua/[assignmentId]/page.tsx   chủ lớp: kết quả bài giao
src/app/moi/[code]/page.tsx                  trang link mời
src/app/lop/actions.ts                       server actions của lớp
src/components/classes/*                     ClassCard, ClassForm, InviteBox, MemberTable, AssignForm
tests/**                                     Vitest; tests/e2e/** Playwright
```

---

### Task 1: Mô hình dữ liệu giai đoạn 3

**Files:**
- Modify: `prisma/schema.prisma`
- Test: `tests/schema3.test.ts`

**Interfaces:**
- Produces (tên chính xác):
  - `enum Visibility` thêm `CLASS`.
  - `enum ClassVisibility { PUBLIC PRIVATE }`, `enum ClassRole { OWNER MEMBER }`.
  - `Classroom { id, name String, description String @default(""), languageId → Language, ownerId → User (Cascade), visibility ClassVisibility, inviteCode String? @unique, createdAt, members ClassMember[], materials Content[], assignments Assignment[], @@index([visibility, createdAt]), @@index([ownerId]) }`. Bất biến (do service giữ): `PRIVATE ⇔ inviteCode != null`.
  - `ClassMember { id, classId → Classroom (Cascade), userId → User (Cascade), role ClassRole @default(MEMBER), joinedAt DateTime @default(now()), @@unique([classId, userId]), @@index([userId]) }`.
  - `Assignment { id, classId → Classroom (Cascade), contentId → Content (Cascade), dueAt DateTime?, createdAt, @@unique([classId, contentId]) }`.
  - `Content` thêm `classId String?` → `Classroom` (`onDelete: Cascade`), `assignments Assignment[]`, `@@index([classId])`.
  - `User` thêm `canCreatePrivateClass Boolean @default(false)`, quan hệ `classesOwned Classroom[]`, `memberships ClassMember[]`.

- [ ] **Step 1: Write the failing test** `tests/schema3.test.ts` (dùng `resetDb`, tạo user/ngôn ngữ trực tiếp bằng Prisma): `Classroom` + `ClassMember` lưu được và `inviteCode` là duy nhất (tạo trùng → lỗi); `@@unique([classId, userId])` chặn thành viên trùng; xóa `Classroom` kéo theo xóa `ClassMember`, `Assignment` **và** `Content` có `classId` đó; xóa `Content` được giao kéo theo xóa `Assignment`; `User.canCreatePrivateClass` mặc định `false`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/schema3.test.ts` — Expected: FAIL (model chưa có).
- [ ] **Step 3: Implement** schema như mục Interfaces; `npx prisma migrate dev --name phase3` cho cơ sở dữ liệu `lingua`, rồi `DATABASE_URL=<lingua_test> npx prisma migrate deploy` cho `lingua_test`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npx vitest run tests/schema3.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"schema: classes, members, assignments"`.

---

### Task 2: Quyền xem nội dung có tính lớp

**Files:**
- Create: `src/server/classes/access.ts`
- Modify: `src/server/vocab/review.ts` (hai chỗ gọi `canView`), `src/server/vocab/practice.ts`, `src/server/exams/attempts.ts`, `src/server/moderation/reports.ts`, `src/server/content/service.ts` (`getContent`)
- Test: `tests/class-access.test.ts`

**Interfaces:**
- Produces:
  - `getClassRole(viewer: Pick<User,"id"> | null, classId: string): Promise<ClassRole | null>`
  - `canAccessContent(content: Pick<Content,"id"|"authorId"|"visibility"|"status"|"classId">, viewer: Pick<User,"id"|"role"> | null): Promise<boolean>`
  - `assertCanAccessContent(...)` cùng tham số, ném `NotFoundError` khi `false`.
  - Luật theo thứ tự: (1) tác giả hoặc ADMIN → `true`; (2) `status !== "PUBLISHED"` → `false`; (3) có `classId`: lớp PUBLIC → `true`, lớp PRIVATE → `true` chỉ khi người xem là thành viên; (4) không có `classId`: `canView(content, viewer, {direct:true})` đúng → `true`; (5) ngược lại, `true` khi người xem là thành viên của một lớp có `Assignment` trỏ tới nội dung này; còn lại `false`.
  - `canView` đồng bộ giữ nguyên chữ ký; vì `CLASS` không phải `PUBLIC`/`UNLISTED` nên tự trả `false` (thêm test khóa hành vi này).
- Consumes: `canView`, `NotFoundError`.

- [ ] **Step 1: Write the failing test** `tests/class-access.test.ts` (dựng trực tiếp bằng Prisma: chủ lớp, thành viên, người ngoài, khách, admin; lớp PUBLIC và PRIVATE, tài liệu `visibility: "CLASS"`): tài liệu lớp PUBLIC → khách `true`; tài liệu lớp PRIVATE → thành viên `true`, người ngoài `false`, khách `false`, admin `true`, tác giả `true`; tài liệu lớp ở `PENDING_REVIEW` → thành viên `false`; `canView` đồng bộ trả `false` cho `visibility: "CLASS"`; nội dung cá nhân PRIVATE đã giao cho lớp → thành viên `true`, người ngoài `false`, và sau khi xóa `Assignment` thành viên `false`; `getClassRole` trả `OWNER`/`MEMBER`/`null`; sau khi xóa dòng `ClassMember` quyền xem biến mất ngay. Thêm các bài kiểm tra để chắc các nơi cũ dùng đúng hàm mới: người ngoài gọi `startAttempt`, `nextReviewCards`, `buildPracticeRound`, `recordReview`, `checkPracticeAnswer`, `reportContent`, `getContent` trên tài liệu lớp private → `NotFoundError` hoặc `null`; thành viên → thành công. Với đề lớp private, thành viên đã nộp bài rồi bị xóa khỏi lớp: `getAttemptResult` và `getAttemptForTaking` ném `NotFoundError`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/class-access.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `access.ts` theo luật trên; thay mọi `canView(..., {direct:true})` trong các file đã liệt kê bằng `await canAccessContent` (không còn lời gọi `canView` nào ngoài `visibility.ts` và `access.ts`: kiểm bằng `grep -rn "canView(" src`); trong `attempts.ts` thêm kiểm tra quyền vào `getAttemptForTaking` và `getAttemptResult` (đọc nội dung của lượt làm rồi `canAccessContent`, người sở hữu lượt làm vẫn phải còn quyền xem nội dung).
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ (các test giai đoạn 1 và 2 không đổi).
- [ ] **Step 5: Commit** `"access: class-aware content permission"`.

---

### Task 3: Dịch vụ lớp học

**Files:**
- Create: `src/server/classes/service.ts`
- Test: `tests/classes.test.ts`

**Interfaces:**
- Consumes: `ContentError`, `ForbiddenError`, `NotFoundError` (`src/server/errors.ts`), `bannedWordsFilter` và `linkFilter` (`src/server/moderation/filters.ts`), `getClassRole`.
- Produces (mã lỗi dùng `ContentError(code, message)` với thông báo tiếng Việt):
  - `type ClassInput = { name: string; description: string; languageId: string; visibility: "PUBLIC" | "PRIVATE" }`
  - `createClass(user: User, input: ClassInput): Promise<Classroom>` — mã lỗi `BANNED` (tài khoản khóa), `INVALID_NAME`, `INVALID_LANGUAGE` (ngôn ngữ phải `APPROVED`), `PLAN_REQUIRED` (private mà cờ trong **cơ sở dữ liệu** là `false`), `LIMIT_REACHED` (đã sở hữu 10 lớp), `BANNED_TEXT` (lớp public: `bannedWordsFilter` hoặc `linkFilter` báo). Tạo luôn dòng `ClassMember` role `OWNER`; lớp PRIVATE có `inviteCode` mới, PUBLIC thì `null`.
  - `updateClass(user: User, id: string, patch: { name?: string; description?: string }): Promise<Classroom>` — chỉ chủ lớp hoặc ADMIN (khác → `ForbiddenError`, lớp không tồn tại → `NotFoundError`); không đổi được `visibility` và `languageId`.
  - `deleteClass(user: User, id: string): Promise<void>` — chủ lớp hoặc ADMIN.
  - `joinPublicClass(user: User, classId: string): Promise<void>` — lớp PRIVATE hoặc không tồn tại → `NotFoundError`; đã là thành viên thì không làm gì (không lỗi); người bị khóa → `ContentError("BANNED", …)`.
  - `previewInvite(code: string): Promise<{ id: string; name: string; ownerName: string; memberCount: number } | null>`
  - `joinByInvite(user: User, code: string): Promise<{ classId: string }>` — mã không khớp → `ContentError("INVALID_INVITE", "Link mời không còn hiệu lực")` (cùng một thông báo cho mã sai và mã cũ); hai lần gọi đồng thời không tạo trùng và không lỗi (dùng `createMany({ skipDuplicates: true })`).
  - `leaveClass(user: User, classId: string): Promise<void>` — chủ lớp → `ContentError("OWNER_CANNOT_LEAVE", …)`.
  - `removeMember(owner: User, classId: string, userId: string): Promise<void>` — chỉ chủ lớp (hoặc ADMIN); không xóa được chính chủ lớp (`OWNER_CANNOT_LEAVE`).
  - `regenerateInvite(user: User, classId: string): Promise<string>` — chỉ chủ lớp (hoặc ADMIN), chỉ lớp PRIVATE (`NOT_PRIVATE` nếu lớp public); trả mã mới, mã cũ hết hiệu lực.
  - `type ClassView = Classroom & { language: Language; owner: Pick<User,"id"|"displayName">; memberCount: number; role: ClassRole | null }`
  - `getClassForViewer(viewer: User | null, id: string): Promise<ClassView | null>` — `null` khi lớp không tồn tại, hoặc lớp PRIVATE mà viewer không phải thành viên (ADMIN thì xem được); `inviteCode` chỉ có trong kết quả khi viewer là chủ lớp hoặc ADMIN (còn lại để `null`).
  - `listPublicClasses(filter: { languageId?: string; cursor?: string; take?: number }): Promise<{ items: (Classroom & { language: Language; memberCount: number })[]; nextCursor: string | null }>` — chỉ lớp PUBLIC.
  - `listMyClasses(user: User): Promise<(ClassView)[]>` — mọi lớp user là thành viên (kể cả private), mới tham gia trước.
  - `listMembers(user: User, classId: string): Promise<{ userId: string; displayName: string; role: ClassRole; joinedAt: Date }[]>` — chỉ chủ lớp hoặc ADMIN, ngược lại `ForbiddenError`.

- [ ] **Step 1: Write the failing test** `tests/classes.test.ts` (mỗi nhóm một `describe`, người dùng và ngôn ngữ dựng bằng Prisma): tạo lớp public (chủ lớp là `OWNER`, `inviteCode` null, `memberCount` 1); private khi cờ `false` → `PLAN_REQUIRED`; private khi đối tượng `user` cũ còn cờ `false` nhưng cơ sở dữ liệu đã bật → thành công; sau khi tắt cờ, lớp private cũ vẫn `getClassForViewer`, `regenerateInvite`, `joinByInvite` bình thường, tạo private mới → `PLAN_REQUIRED`; mã mời dài 22 ký tự, ký tự `[A-Za-z0-9_-]`, hai lớp có mã khác nhau; tên rỗng hoặc 81 ký tự → `INVALID_NAME`; tên lớp public chứa `https://spam.example` → `BANNED_TEXT` còn lớp private cùng tên được tạo; đủ 10 lớp thì lớp thứ 11 → `LIMIT_REACHED`; người bị khóa tạo/tham gia → `BANNED`; `joinPublicClass` hai lần → một dòng thành viên; `joinPublicClass` vào lớp private → `NotFoundError`; `joinByInvite` đúng mã → thành viên; mã sai → `INVALID_INVITE`; sau `regenerateInvite` mã cũ → `INVALID_INVITE` và mã mới vào được; `Promise.all` hai `joinByInvite` cùng người → đúng một dòng thành viên, không ném lỗi; `getClassForViewer` lớp private: người ngoài và khách → `null`, thành viên có kết quả nhưng `inviteCode === null`, chủ lớp thấy `inviteCode`; `leaveClass` thành viên → mất quyền, chủ lớp → `OWNER_CANNOT_LEAVE`; `removeMember` bởi người không phải chủ → `ForbiddenError`, xóa chính chủ → `OWNER_CANNOT_LEAVE`; `listPublicClasses` không bao giờ chứa lớp private (kể cả lọc theo ngôn ngữ) và phân trang đúng; `listMyClasses` có cả lớp private đã tham gia; `listMembers` bởi thành viên thường → `ForbiddenError`; `updateClass` không đổi được visibility (trường bị bỏ qua), người khác → `ForbiddenError`; `deleteClass` xóa luôn thành viên và tài liệu lớp.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/classes.test.ts` — Expected: FAIL (module chưa có).
- [ ] **Step 3: Implement** theo chữ ký trên. Mã mời: `randomBytes(16).toString("base64url")`. `createClass` đọc `canCreatePrivateClass` bằng `prisma.user.findUniqueOrThrow` và đếm số lớp sở hữu trong cùng transaction với việc tạo lớp.
- [ ] **Step 4: Run test to verify it passes** — Run: `npx vitest run tests/classes.test.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"classes: service, invite, membership"`.

---

### Task 4: Tài liệu của lớp

**Files:**
- Modify: `src/server/content/service.ts`
- Test: `tests/class-content.test.ts`

**Interfaces:**
- Consumes: `getClassRole`, `Classroom`.
- Produces:
  - `ContentInput` thêm `classId?: string`.
  - `createContent(author, input)` khi có `classId`: lớp phải tồn tại và `author` là **chủ lớp** (khác → `ForbiddenError`; lớp không tồn tại → `NotFoundError`); bỏ qua `input.visibility` và `input.languageId`, dùng `visibility: "CLASS"` và ngôn ngữ của lớp; kiểm duyệt dùng mức `PUBLIC` nếu lớp public (đi qua `moderate` đầy đủ) và `PRIVATE` nếu lớp private (không quét), phần còn lại (`assertWithinRateLimit`, kiểm hợp lệ) giữ nguyên.
  - Không có `classId` mà `visibility === "CLASS"` → `ContentError("INVALID_VISIBILITY", …)`.
  - `updateContent` với tài liệu lớp: `visibility`, `languageId`, `classId` bất biến (bỏ qua giá trị trong `patch`); kiểm duyệt lại theo mức của lớp như trên.
  - `ContentFull` thêm `classId: string | null` (đã có trên `Content`) và `classroom: Pick<Classroom,"id"|"name"|"visibility"> | null` do `getContent` nạp.
- Quyền xem do `getContent` đã dùng `canAccessContent` ở Task 2.

- [ ] **Step 1: Write the failing test** `tests/class-content.test.ts`: chủ lớp đăng bài viết, bộ từ vựng và bộ đề vào lớp private → `visibility === "CLASS"`, `status === "PUBLISHED"` ngay cả khi nội dung chứa hai link (không quét), `languageId` bằng của lớp dù `input.languageId` khác; cùng nội dung chứa từ cấm vào lớp **public** → `PENDING_REVIEW`; thành viên thường hoặc người ngoài đăng với `classId` → `ForbiddenError`; `classId` không tồn tại → `NotFoundError`; `visibility: "CLASS"` không kèm `classId` → `INVALID_VISIBILITY`; `updateContent` thử đặt `visibility: "PUBLIC"` hoặc `languageId` khác trên tài liệu lớp → vẫn `CLASS` và ngôn ngữ cũ; `getContent` tài liệu lớp private: thành viên có, người ngoài và khách `null`; `listPublic` và `listPublic({authorId})` không chứa tài liệu lớp (cả lớp public lẫn private); `listMine` của chủ lớp có chứa chúng.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/class-content.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** trong `service.ts`; hàm phụ `moderationVisibility(classroom): Visibility` ánh xạ lớp → mức đưa cho `moderate`.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"classes: class materials"`.

---

### Task 5: Giao bài và kết quả của lớp

**Files:**
- Create: `src/server/classes/assignments.ts`
- Test: `tests/assignments.test.ts`

**Interfaces:**
- Consumes: `getClassRole`, `canAccessContent` (Task 2), `ForbiddenError`, `NotFoundError`, `ContentError`.
- Produces:
  - `assignContent(owner: User, classId: string, contentId: string, dueAt?: Date | null): Promise<Assignment>` — chỉ chủ lớp (khác → `ForbiddenError`). Nội dung phải là `EXAM` hoặc `VOCAB_SET`, `status === "PUBLISHED"`, và thuộc một trong: tài liệu của chính lớp này, do chính chủ lớp viết, hoặc `visibility === "PUBLIC"`; vi phạm → `ContentError("INVALID_ASSIGNMENT", …)` (nội dung PRIVATE/UNLISTED của người khác, tài liệu của lớp khác, chưa duyệt, hoặc loại bài viết/bài học). Giao lần hai cùng nội dung cập nhật `dueAt` (upsert theo `classId_contentId`).
  - `unassign(owner: User, classId: string, assignmentId: string): Promise<void>` — chủ lớp; assignment không thuộc lớp → `NotFoundError`.
  - `type AssignmentView = { id: string; dueAt: Date | null; createdAt: Date; content: { id: string; title: string; type: ContentType } }`
  - `listAssignments(viewer: User, classId: string): Promise<AssignmentView[]>` — chủ lớp, thành viên hoặc ADMIN thấy danh sách (mới nhất trước); người chưa là thành viên của lớp **public** nhận `[]` (không lỗi, để trang lớp public vẫn hiển thị); người ngoài lớp **private** → `NotFoundError`.
  - `type MemberResult = { userId: string; displayName: string } & ( { kind: "EXAM"; attempts: number; bestScore: number | null; maxScore: number | null; bestSubmittedAt: Date | null; afterDue: boolean } | { kind: "VOCAB_SET"; studied: number; total: number } )`
  - `getAssignmentResults(owner: User, classId: string, assignmentId: string): Promise<{ assignment: AssignmentView; rows: MemberResult[] }>` — chỉ chủ lớp hoặc ADMIN (thành viên khác → `ForbiddenError`). Hàng của mọi thành viên **trừ chủ lớp**, kể cả người chưa làm (`attempts: 0`, `bestScore: null`). Với đề: chỉ tính lượt `SUBMITTED`; lượt tốt nhất = tỉ lệ `score/maxScore` cao nhất (hòa thì lượt sớm hơn); `afterDue` = lượt tốt nhất nộp sau `dueAt`. Với bộ từ vựng: `studied` = số từ của bộ mà thành viên có `VocabProgress`.

- [ ] **Step 1: Write the failing test** `tests/assignments.test.ts`: giao bộ đề của chính lớp, bộ từ vựng PUBLIC của người khác, đề cá nhân PRIVATE của chính chủ lớp → thành công và thành viên làm được `startAttempt` trên đề PRIVATE đó (người ngoài vẫn `NotFoundError`); giao đề PRIVATE của người khác, đề `PENDING_REVIEW`, bài viết, tài liệu của lớp khác → `INVALID_ASSIGNMENT`; thành viên thường giao → `ForbiddenError`; giao hai lần → một dòng, `dueAt` mới; `unassign` rồi thành viên mất quyền với đề PRIVATE vừa giao; xóa nội dung đang giao → `listAssignments` rỗng; `listAssignments`: thành viên thấy, người ngoài lớp private → `NotFoundError`, người ngoài lớp public → `[]`; `getAssignmentResults` đề: ba thành viên (một chưa làm, một làm hai lượt 1/4 rồi 3/4, một nộp sau hạn) → đúng `attempts`, `bestScore`, `afterDue`, hàng chưa làm có `bestScore: null`, **không có hàng của chủ lớp**, lượt `IN_PROGRESS` không được tính; `getAssignmentResults` bởi thành viên → `ForbiddenError`; bộ từ vựng: `studied/total` đúng sau khi một thành viên ôn 2 trong 3 từ.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/assignments.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** theo chữ ký; lấy kết quả bằng hai truy vấn gộp (`groupBy`/`findMany` theo danh sách `userId`), không truy vấn từng thành viên.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test` — Expected: PASS toàn bộ.
- [ ] **Step 5: Commit** `"classes: assignments and results"`.

---

### Task 6: Cờ gói do quản trị viên bật

**Files:**
- Modify: `src/app/quan-tri/actions.ts`, `src/app/quan-tri/nguoi-dung/page.tsx`, `src/server/classes/service.ts`
- Test: `tests/plan-flag.test.ts`, `tests/e2e/admin-plan.spec.ts`

**Interfaces:**
- Produces:
  - `setPrivateClassAllowed(admin: User, userId: string, allowed: boolean): Promise<void>` trong `src/server/classes/service.ts` — không phải ADMIN → `ForbiddenError`; người dùng không tồn tại → `NotFoundError`.
  - `setPrivateClassAllowedAction(formData)` trong `src/app/quan-tri/actions.ts` (trường `userId`, `allowed`).
  - Trang quản trị Người dùng thêm cột "Gói" với trạng thái "Có thể tạo lớp private" / "Chưa có gói" và nút "Bật gói" / "Tắt gói" (có nhãn truy cập riêng cho từng hàng).

- [ ] **Step 1: Write the failing test** `tests/plan-flag.test.ts`: admin bật rồi người dùng tạo được lớp private; admin tắt → tạo mới `PLAN_REQUIRED`; người thường gọi → `ForbiddenError`. `tests/e2e/admin-plan.spec.ts`: admin vào Quản trị → Người dùng, bấm "Bật gói" của một người → hàng hiện "Có thể tạo lớp private" và cơ sở dữ liệu có cờ `true`; người thường vào `/quan-tri` bị chặn như giai đoạn 1.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx vitest run tests/plan-flag.test.ts && npx playwright test tests/e2e/admin-plan.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** hàm, action và cột trên trang theo phong cách bảng hiện có.
- [ ] **Step 4: Run test to verify it passes** — Run: các lệnh trên — Expected: PASS.
- [ ] **Step 5: Commit** `"admin: toggle private class plan flag"`.

---

### Task 7: Danh sách lớp và tạo lớp

**Files:**
- Create: `src/app/lop/page.tsx`, `src/app/lop/tao/page.tsx`, `src/app/lop/actions.ts`, `src/components/classes/{ClassCard,ClassForm}.tsx`
- Modify: `src/components/shell/Header.tsx`, `src/components/shell/MobileNav.tsx`, `src/i18n/vi.ts` (`navClasses: "Lớp học"`), `src/app/globals.css`, `tests/e2e/helpers.ts`
- Test: `tests/e2e/classes-list.spec.ts`

**Interfaces:**
- Consumes: `createClass`, `listPublicClasses`, `listMyClasses` (Task 3).
- Produces:
  - `createClassAction(prev, formData)` trong `src/app/lop/actions.ts` dùng `useActionState` như các action cũ (trả `{ error?: string; values?: … }`), thành công thì `redirect("/lop/<id>")`; lỗi `PLAN_REQUIRED` hiện thông báo bên cạnh lựa chọn private.
  - Trang `/lop`: phần "Lớp của tôi" (khi đăng nhập), phần "Khám phá lớp công khai" có lọc ngôn ngữ và "Tải thêm", nút "Tạo lớp"; trạng thái rỗng cho từng phần.
  - Trang `/lop/tao`: yêu cầu đăng nhập (khách → `/dang-nhap`); lựa chọn "Công khai" / "Riêng tư"; nếu `canCreatePrivateClass` là `false`, lựa chọn riêng tư vẫn hiện nhưng bị vô hiệu kèm dòng "Lớp riêng tư cần gói. Liên hệ quản trị viên để được bật."; giữ lại giá trị đã nhập khi lỗi.
  - Mục "Lớp học" trên thanh điều hướng và menu điện thoại.
  - Helper e2e `makeClass(ownerId: string, o?: { name?: string; visibility?: "PUBLIC" | "PRIVATE"; members?: string[]; code?: string }): Promise<Classroom & { inviteCode: string | null }>` và `setPlan(userId: string, on: boolean): Promise<void>` trong `tests/e2e/helpers.ts` (gọi thẳng service/Prisma).

- [ ] **Step 1: Write the failing test** `tests/e2e/classes-list.spec.ts`: người đã đăng nhập tạo lớp công khai "Tiếng Nhật N5" → tới trang lớp với tên đó; lớp công khai xuất hiện ở `/lop` cho khách; lớp private (qua `makeClass`) **không** xuất hiện ở `/lop` của khách, của người ngoài, và không xuất hiện khi lọc theo ngôn ngữ, nhưng xuất hiện ở "Lớp của tôi" của chủ lớp và thành viên; người không có gói thấy lựa chọn "Riêng tư" bị vô hiệu kèm dòng giải thích, bật gói bằng `setPlan` rồi tải lại thì chọn được và tạo được lớp private; tên lớp trống → lỗi tiếng Việt gắn với ô tên và dữ liệu đã nhập còn nguyên; khách vào `/lop/tao` → `/dang-nhap`; không có tràn ngang ở 375px cho `/lop` và `/lop/tao`.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/classes-list.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** trang, action, component và CSS theo `docs/design-direction.md` (thẻ lớp: tên lớn, ngôn ngữ, số thành viên, huy hiệu "Công khai"/"Riêng tư" bằng chữ chứ không chỉ màu).
- [ ] **Step 4: Run test to verify it passes** — Run: `npx tsc --noEmit && npx playwright test tests/e2e/classes-list.spec.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"ui: class list and create"`.

---

### Task 8: Trang lớp, quản lý và link mời

**Files:**
- Create: `src/app/lop/[id]/page.tsx`, `src/app/lop/[id]/quan-ly/page.tsx`, `src/app/moi/[code]/page.tsx`, `src/components/classes/{InviteBox,MemberTable}.tsx`
- Modify: `src/app/lop/actions.ts`, `src/app/(auth)/actions.ts` và hai trang đăng nhập/đăng ký (hỗ trợ `?next=`), `src/app/viet/page.tsx` + `src/components/content/Editor.tsx` + `src/app/c/actions.ts` (đăng tài liệu cho lớp qua `/viet?lop=<id>`), `src/components/content/ContentCard.tsx` (huy hiệu "Trong lớp"), `src/app/c/[id]/page.tsx` (liên kết "Về lớp <tên>" cho tài liệu lớp), `src/app/globals.css`
- Test: `tests/e2e/class-pages.spec.ts`, `tests/e2e/class-private.spec.ts`

**Interfaces:**
- Consumes: Task 3 và 4.
- Produces:
  - Actions: `joinClassAction(classId)`, `leaveClassAction(classId)`, `joinByInviteAction(code)`, `removeMemberAction(classId, userId)`, `regenerateInviteAction(classId)`, `updateClassAction`, `deleteClassAction(classId)`.
  - `safeNext(path: string | null | undefined): string` trong `src/server/auth/session.ts` (hoặc file nhỏ riêng): chỉ trả đường dẫn nội bộ bắt đầu bằng một dấu `/` (không `//`, không có scheme, không `\`); còn lại trả `"/"`. Đăng nhập/đăng ký thành công chuyển tới `safeNext(next)`.
  - `/lop/<id>`: tiêu đề lớp, ngôn ngữ, người sở hữu, số thành viên; khách và người ngoài thấy nút "Tham gia lớp" (khách: liên kết đăng nhập kèm `next`); thành viên thấy "Rời lớp"; chủ lớp thấy "Quản lý lớp" và "Đăng tài liệu"; danh sách **Tài liệu của lớp** (thẻ nội dung) có trạng thái rỗng. Lớp private với người ngoài → 404 chuẩn của trang.
  - `/lop/<id>/quan-ly` (chỉ chủ lớp/ADMIN, người khác 404): sửa tên và mô tả; với lớp private hiển thị hộp link mời `…/moi/<mã>` (nút sao chép, nút "Tạo lại link" kèm cảnh báo link cũ sẽ hết hiệu lực); bảng thành viên với nút "Xóa khỏi lớp" (nhãn truy cập nêu tên thành viên); vùng "Xóa lớp" có bước xác nhận.
  - `/moi/<code>`: mã đúng → hiện tên lớp, chủ lớp, số thành viên và nút "Tham gia lớp" (form POST); khách → thông điệp và liên kết "Đăng nhập" / "Đăng ký" có `next=/moi/<code>`; đã là thành viên → liên kết "Vào lớp"; mã sai hoặc cũ → trang "Link mời không còn hiệu lực". Trang này **không** thay đổi dữ liệu khi chỉ mở.
  - `/viet?lop=<id>`: chỉ chủ lớp (người khác nhận 404); form ẩn ô "Ai xem được" và "Ngôn ngữ", hiện dòng "Đăng vào lớp <tên>"; action gửi `classId`.

- [ ] **Step 1: Write the failing test** `tests/e2e/class-pages.spec.ts`: khách mở lớp public thấy tài liệu của lớp (một bài viết do chủ lớp đăng qua service) nhưng thấy "Đăng nhập để tham gia"; người dùng bấm "Tham gia lớp" → thành viên (số thành viên tăng, nút đổi thành "Rời lớp"), bấm "Rời lớp" → quay lại như người ngoài; chủ lớp bấm "Đăng tài liệu", viết bài trong `/viet?lop=` (không thấy ô chọn ngôn ngữ và quyền xem) → bài hiện ở lớp; người không phải chủ lớp mở `/viet?lop=<id>` → 404; người không phải chủ lớp mở `/lop/<id>/quan-ly` → 404; chủ lớp sửa tên lớp thành công; xóa lớp có xác nhận → về `/lop` và các trang cũ 404. `tests/e2e/class-private.spec.ts`: người ngoài và khách mở `/lop/<id>` của lớp private và `/c/<id>` của tài liệu lớp private → "Không tìm thấy trang này" (và tài liệu **không** có trong `/kham-pha` hay trang cá nhân của chủ lớp); mở `/moi/<mã>` bằng khách → thấy tên lớp và liên kết đăng nhập, mở lại sau khi đăng nhập qua `next` rồi bấm "Tham gia lớp" → vào lớp và xem được tài liệu; chỉ **mở** `/moi/<mã>` (không bấm) rồi kiểm cơ sở dữ liệu → chưa có thành viên; chủ lớp bấm "Tạo lại link" → mã cũ hiện "Link mời không còn hiệu lực", mã mới vào được; chủ lớp bấm "Xóa khỏi lớp" cho một thành viên → thành viên đó tải lại `/lop/<id>` và `/c/<id>` đều 404; thành viên chạy mã `next` giả như `//evil.example` hoặc `https://evil.example` khi đăng nhập → về `/`; không tràn ngang ở 375px cho trang lớp, quản lý và lời mời.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/class-pages.spec.ts tests/e2e/class-private.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** các trang, action và phần `next`; thêm test đơn vị nhỏ `tests/safe-next.test.ts` cho `safeNext` (`"/moi/abc"` giữ nguyên, `"//evil.com"`, `"https://x"`, `"/\\evil"`, `""`, `null` → `"/"`). Link sao chép dùng `navigator.clipboard` kèm ô chữ chọn sẵn làm phương án dự phòng.
- [ ] **Step 4: Run test to verify it passes** — Run: `npx tsc --noEmit && npx vitest run tests/safe-next.test.ts && npx playwright test tests/e2e/class-pages.spec.ts tests/e2e/class-private.spec.ts` — Expected: PASS. Chụp ảnh ở 375px và 1280px để tự đánh giá giao diện.
- [ ] **Step 5: Commit** `"ui: class page, management, invite"`.

---

### Task 9: Giao bài và xem kết quả trong giao diện

**Files:**
- Create: `src/app/lop/[id]/ket-qua/[assignmentId]/page.tsx`, `src/components/classes/AssignForm.tsx`
- Modify: `src/app/lop/[id]/page.tsx`, `src/app/lop/actions.ts`, `src/app/c/[id]/page.tsx`, `src/app/globals.css`
- Test: `tests/e2e/class-assign.spec.ts`

**Interfaces:**
- Consumes: Task 5.
- Produces:
  - Actions `assignAction(prev, formData)` (trường `classId`, `contentId`, `dueAt` tùy chọn) và `unassignAction(classId, assignmentId)`.
  - Trang lớp thêm mục **Bài được giao** cho thành viên và chủ lớp (tiêu đề, loại, hạn nếu có, liên kết tới `/c/<id>`; quá hạn ghi bằng chữ "Đã quá hạn"); chủ lớp có form "Giao bài" (ô chọn gồm đề và bộ từ vựng đã đăng của chính họ, kể cả tài liệu của lớp) và nút "Bỏ giao" từng dòng, cùng liên kết "Xem kết quả".
  - `/lop/<id>/ket-qua/<assignmentId>`: bảng thành viên (đề: số lượt, điểm tốt nhất dạng `điểm/tổng`, "Chưa làm", nhãn "Sau hạn" bằng chữ; bộ từ vựng: `đã học x/y từ`); chỉ chủ lớp/ADMIN, người khác 404; trạng thái rỗng "Chưa có thành viên nào".
  - Trang `/c/<id>` của nội dung đang được giao mà người xem là thành viên: hiện dòng "Được giao trong lớp <tên>" (dùng dữ liệu `Assignment`).

- [ ] **Step 1: Write the failing test** `tests/e2e/class-assign.spec.ts`: chủ lớp giao một đề (tài liệu của lớp) với hạn; thành viên vào lớp thấy "Bài được giao", mở đề, làm và nộp; chủ lớp mở "Xem kết quả" thấy tên thành viên và điểm đúng, một thành viên khác chưa làm hiện "Chưa làm"; thành viên mở `/lop/<id>/ket-qua/<assignmentId>` → 404; chủ lớp giao đề **PRIVATE cá nhân** của mình → thành viên làm được, người ngoài mở `/c/<id>` của đề đó vẫn 404; "Bỏ giao" → mục biến mất và thành viên không mở được đề PRIVATE cá nhân nữa; chỉnh form giao bài với `contentId` của đề PRIVATE do người khác viết (gửi thẳng bằng `page.request`) → bị từ chối, không có dòng giao nào; bộ từ vựng được giao hiện `đã học 2/3 từ` sau khi thành viên ôn hai thẻ.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/class-assign.spec.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** form, bảng và trang kết quả theo phong cách bảng `vocab` hiện có (tiêu đề cột có `scope="col"`, tên thành viên là `th scope="row"`).
- [ ] **Step 4: Run test to verify it passes** — Run: `npx tsc --noEmit && npx playwright test tests/e2e/class-assign.spec.ts` — Expected: PASS.
- [ ] **Step 5: Commit** `"ui: assignments and class results"`.

---

### Task 10: Hành trình trọn vẹn và hoàn thiện

**Files:**
- Modify: `README.md`
- Test: `tests/e2e/journey3.spec.ts`

**Interfaces:**
- Consumes: mọi thứ ở Task 1 đến 9.
- Produces: README cập nhật (giai đoạn 3); không thêm API mới.

- [ ] **Step 1: Write the failing test** `tests/e2e/journey3.spec.ts`: ba người dùng qua giao diện thật. Quản trị viên bật gói cho cô Lan; cô Lan tạo lớp **private** "Luyện thi N5", đăng một bộ đề vào lớp và giao bài, lấy link mời; Minh mở link khi chưa đăng nhập → đăng ký qua `next` → tham gia → làm đề → thấy điểm; Hoa (người ngoài) mở link mời cũ sau khi cô Lan tạo lại link → "Link mời không còn hiệu lực" và mở thẳng đề → 404; cô Lan xem bảng kết quả thấy Minh; cô Lan xóa Minh khỏi lớp → Minh không mở được đề lẫn kết quả cũ (404); admin tắt gói của cô Lan → lớp private cũ của cô vẫn mở được và tạo lớp private mới bị chặn bằng thông báo gói; cô Lan xóa lớp → mọi trang liên quan 404.
- [ ] **Step 2: Run test to verify it fails** — Run: `npx playwright test tests/e2e/journey3.spec.ts` — Expected: FAIL (hoặc PASS ngay nếu các task trước đã đủ; khi đó ghi nhận là test xác nhận, không cần mã mới).
- [ ] **Step 3: Implement** các sửa lỗi mà hành trình phát hiện (nếu có); cập nhật README: mô tả giai đoạn 3, cách bật gói cho người dùng, ghi chú link mời.
- [ ] **Step 4: Run test to verify it passes** — Run: `npm test && npx playwright test` — Expected: PASS toàn bộ; ghi lại số test.
- [ ] **Step 5: Commit** `"journey: phase 3 end to end, readme"`.

---

## Tự rà soát

- **Độ phủ spec (giai đoạn 3):** lớp public/private và link mời, tạo lại mã, xóa thành viên (T3, T8) · tạo lớp private cần gói, cờ do admin bật, gói hết hạn giữ lớp cũ (T3, T6, T7) · tài liệu riêng của lớp theo quyền của lớp (T2, T4, T8) · chủ lớp giao bài và xem kết quả thành viên (T5, T9) · kiểm duyệt: lớp public quét, lớp private chỉ khi báo cáo (T3, T4, T2) · không rò nội dung lớp private (T2, T8, T10) · UI đẹp (T7 đến T9). Xếp hạng theo lớp thuộc giai đoạn 4.
- **Nhất quán kiểu:** `ClassInput`, `ClassView`, `AssignmentView`, `MemberResult`, `canAccessContent`, `getClassRole` định nghĩa ở task tạo ra chúng và dùng cùng tên ở các task sau; mã lỗi `ContentError` liệt kê ở T3 (`PLAN_REQUIRED`, `INVALID_INVITE`, `OWNER_CANNOT_LEAVE`, `LIMIT_REACHED`, `BANNED_TEXT`, `INVALID_NAME`, `NOT_PRIVATE`) và T4 (`INVALID_VISIBILITY`), T5 (`INVALID_ASSIGNMENT`).
- **Review Focus → test:** (1) T2 và T8 `class-private` · (2) T2, T3, T8, T10 · (3) T3 (đồng thời), T8 (mở link không tham gia) · (4) T3, T6 · (5) T1, T3, T5 · (6) T4, T5, T9.
- **Quyết định của người lập kế hoạch (cần ghi vào ledger khi thực thi, người dùng có thể đổi):** chỉ chủ lớp đăng tài liệu và giao bài (thành viên không đăng); tài liệu lớp dùng ngôn ngữ của lớp; `visibility` và ngôn ngữ của lớp không đổi sau khi tạo; chỉ giao được đề và bộ từ vựng; nội dung cá nhân đã giao thì thành viên xem được cho đến khi bỏ giao; người bị xóa khỏi lớp public có thể tham gia lại, người bị xóa khỏi lớp private chỉ vào lại được nếu chủ lớp không tạo lại mã (nên chủ lớp tạo lại mã sau khi xóa người); thành viên không xem được kết quả của nhau, chỉ chủ lớp xem; hạn nộp chỉ để hiển thị và gắn nhãn "Sau hạn", không chặn làm bài; thành viên bị xóa mất quyền xem cả kết quả cũ của đề trong lớp; chưa có nút báo cáo cho chính lớp (chỉ cho tài liệu của lớp), ADMIN xóa được lớp bằng quyền chủ lớp.
