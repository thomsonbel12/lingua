import type { Classroom, Content, ContentStatus, ContentType, Language, Prisma, Question, User, VocabItem, Visibility } from "@prisma/client";
import { prisma } from "@/server/db";
import { ContentError, ForbiddenError, NotFoundError } from "@/server/errors";
import { questionsText, validateQuestions, validateTimeLimit, type QuestionInput } from "@/server/exams/schema";
import { moderate } from "@/server/moderation/filters";
import { assertWithinRateLimit } from "@/server/moderation/rateLimit";
import { canAccessContent } from "@/server/classes/access";

export { ContentError };

export type VocabInput = { term: string; meaning: string; pronunciation?: string; example?: string };
export type ContentInput = {
  type: ContentType;
  title: string;
  body: string;
  languageId: string;
  visibility: Visibility;
  vocabItems?: VocabInput[];
  questions?: QuestionInput[];
  timeLimitMinutes?: number | null;
  showAnswers?: boolean;
  classId?: string;
};

const MAX_TITLE = 150;

function cleanVocab(items: VocabInput[] = []) {
  return items
    .map((v) => ({
      term: v.term.trim(),
      meaning: v.meaning.trim(),
      pronunciation: v.pronunciation?.trim() || null,
      example: v.example?.trim() || null,
    }))
    .filter((v) => v.term && v.meaning);
}

async function validate(input: ContentInput) {
  const title = input.title.trim();
  if (!title) throw new ContentError("INVALID_TITLE", "Hãy nhập tiêu đề");
  if (title.length > MAX_TITLE) throw new ContentError("INVALID_TITLE", `Tiêu đề tối đa ${MAX_TITLE} ký tự`);
  const lang = await prisma.language.findUnique({ where: { id: input.languageId } });
  if (!lang || lang.status !== "APPROVED") throw new ContentError("INVALID_LANGUAGE", "Ngôn ngữ không hợp lệ");
  const vocab = cleanVocab(input.vocabItems);
  if (input.type === "VOCAB_SET" && vocab.length === 0) {
    throw new ContentError("EMPTY_VOCAB", "Bộ từ vựng cần ít nhất một từ");
  }
  let questions: ReturnType<typeof validateQuestions> | undefined;
  let timeLimitSeconds: number | null = null;
  if (input.type === "EXAM") {
    questions = validateQuestions(input.questions);
    timeLimitSeconds = validateTimeLimit(input.timeLimitMinutes);
  }
  return { title, vocab, questions, timeLimitSeconds };
}

/** Mức đưa cho bộ lọc kiểm duyệt: lớp public quét như nội dung public, lớp private không quét. */
function moderationVisibility(cls: { visibility: "PUBLIC" | "PRIVATE" }): Visibility {
  return cls.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE";
}

function assertCanPost(user: User) {
  if (user.status === "BANNED") throw new ContentError("BANNED", "Tài khoản của bạn đã bị khóa");
}

async function decideStatus(author: User, title: string, input: ContentInput, vocab: ReturnType<typeof cleanVocab>, contentId?: string, questions?: QuestionInput[]): Promise<ContentStatus> {
  const verdict = await moderate({
    contentId, author, title, body: input.body, visibility: input.visibility,
    extraText: [vocab.map((v) => `${v.term} ${v.meaning} ${v.example ?? ""}`).join("\n"), questions ? questionsText(questions) : ""].join("\n"),
  });
  return verdict.decision === "PUBLISH" ? "PUBLISHED" : "PENDING_REVIEW";
}

export async function createContent(author: User, input: ContentInput): Promise<Content> {
  assertCanPost(author);
  let modVis: Visibility = input.visibility;
  if (input.classId) {
    const cls = await prisma.classroom.findUnique({ where: { id: input.classId } });
    if (!cls) throw new NotFoundError("Không tìm thấy lớp");
    if (cls.ownerId !== author.id) throw new ForbiddenError("Chỉ chủ lớp mới đăng được tài liệu vào lớp");
    input = { ...input, visibility: "CLASS", languageId: cls.languageId };
    modVis = moderationVisibility(cls);
  } else if (input.visibility === "CLASS") {
    throw new ContentError("INVALID_VISIBILITY", "Mức hiển thị không hợp lệ");
  }
  const { title, vocab, questions, timeLimitSeconds } = await validate(input);
  await assertWithinRateLimit(author);
  const status = await decideStatus(author, title, { ...input, visibility: modVis }, vocab, undefined, questions);
  return prisma.content.create({
    data: {
      type: input.type, title, body: input.body, languageId: input.languageId,
      authorId: author.id, visibility: input.visibility, status, classId: input.classId ?? null,
      vocabItems: { create: vocab.map((v, position) => ({ ...v, position })) },
      ...(input.type === "EXAM"
        ? {
            timeLimitSeconds,
            showAnswers: input.showAnswers ?? true,
            questions: { create: (questions ?? []).map((q, position) => ({ ...q, position })) },
          }
        : {}),
    },
  });
}

export async function updateContent(user: User, id: string, patch: Partial<ContentInput>): Promise<Content> {
  const existing = await prisma.content.findUnique({ where: { id }, include: { vocabItems: true, questions: { orderBy: { position: "asc" } } } });
  if (!existing) throw new NotFoundError();
  if (existing.authorId !== user.id) throw new ForbiddenError();
  if (existing.status === "REMOVED") throw new ForbiddenError("Nội dung này đã bị gỡ nên không thể chỉnh sửa");
  assertCanPost(user);
  const merged: ContentInput = {
    type: existing.type, title: existing.title, body: existing.body, languageId: existing.languageId,
    visibility: existing.visibility,
    vocabItems: existing.vocabItems.map((v) => ({ term: v.term, meaning: v.meaning, pronunciation: v.pronunciation ?? undefined, example: v.example ?? undefined })),
    questions: existing.questions.map((q) => ({ kind: q.kind, prompt: q.prompt, choices: q.choices, correct: q.correct, explanation: q.explanation ?? undefined, points: q.points })),
    timeLimitMinutes: existing.timeLimitSeconds === null ? null : existing.timeLimitSeconds / 60,
    showAnswers: existing.showAnswers,
    ...patch,
  } as ContentInput;
  merged.type = existing.type; // không đổi loại sau khi tạo
  let modVis: Visibility = merged.visibility;
  if (existing.classId) {
    // Tài liệu lớp: mức hiển thị, ngôn ngữ và lớp bất biến.
    const cls = await prisma.classroom.findUniqueOrThrow({ where: { id: existing.classId } });
    merged.visibility = "CLASS"; merged.languageId = existing.languageId; merged.classId = existing.classId;
    modVis = moderationVisibility(cls);
  } else if (merged.visibility === "CLASS") {
    throw new ContentError("INVALID_VISIBILITY", "Mức hiển thị không hợp lệ");
  }
  const { title, vocab, questions, timeLimitSeconds } = await validate(merged);
  const data: Prisma.ContentUpdateInput = {
    title, body: merged.body, visibility: merged.visibility,
    language: { connect: { id: merged.languageId } },
    ...(existing.type === "EXAM" ? { timeLimitSeconds, showAnswers: merged.showAnswers ?? true } : {}),
  };
  // Kiểm duyệt lại khi nội dung công khai thay đổi hoặc vừa được chuyển sang PUBLIC.
  if (modVis === "PUBLIC") {
    data.status = await decideStatus(user, title, { ...merged, visibility: modVis }, vocab, id, questions);
  } else if (existing.status === "PENDING_REVIEW" || existing.status === "PUBLISHED") {
    data.status = "PUBLISHED";
  }
  return prisma.$transaction(async (tx) => {
    if (patch.vocabItems) {
      await tx.vocabItem.deleteMany({ where: { contentId: id } });
      await tx.vocabItem.createMany({ data: vocab.map((v, position) => ({ ...v, position, contentId: id })) });
    }
    if (existing.type === "EXAM" && patch.questions) {
      await tx.question.deleteMany({ where: { contentId: id } });
      await tx.question.createMany({ data: (questions ?? []).map((q, position) => ({ ...q, position, contentId: id })) });
    }
    return tx.content.update({ where: { id }, data });
  });
}

export async function deleteContent(user: User, id: string): Promise<void> {
  const c = await prisma.content.findUnique({ where: { id } });
  if (!c) throw new NotFoundError();
  if (c.authorId !== user.id && user.role !== "ADMIN") throw new ForbiddenError();
  await prisma.content.delete({ where: { id } });
}

export type ContentFull = Content & { vocabItems: VocabItem[]; questions: Question[]; author: User; language: Language; classroom: Pick<Classroom, "id" | "name" | "visibility"> | null };

export async function getContent(id: string, viewer: User | null): Promise<ContentFull | null> {
  const c = await prisma.content.findUnique({
    where: { id },
    include: { vocabItems: { orderBy: { position: "asc" } }, questions: { orderBy: { position: "asc" } }, author: true, language: true, classroom: { select: { id: true, name: true, visibility: true } } },
  });
  if (!c || !(await canAccessContent(c, viewer))) return null;
  return c;
}

export async function listPublic(filter: { languageId?: string; type?: ContentType; authorId?: string; cursor?: string; take?: number }) {
  const take = Math.min(Math.max(filter.take ?? 20, 1), 50);
  const rows = await prisma.content.findMany({
    where: { visibility: "PUBLIC", status: "PUBLISHED", languageId: filter.languageId, type: filter.type, authorId: filter.authorId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 0 } : {}),
    include: { author: true, language: true },
  });
  const hasMore = rows.length > take;
  const items = hasMore ? rows.slice(0, take) : rows;
  return { items, nextCursor: hasMore ? rows[take].id : null };
}

export function listMine(user: User, filter: { type?: ContentType } = {}) {
  return prisma.content.findMany({
    where: { authorId: user.id, type: filter.type },
    orderBy: { createdAt: "desc" },
    include: { language: true },
  });
}
