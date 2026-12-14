import type { User, Visibility } from "@prisma/client";
import { prisma } from "@/server/db";
import { BANNED_WORDS } from "./banned-words";
import { isNewAccount } from "./rateLimit";

export type ModerationCtx = {
  author: User;
  title: string;
  body: string;
  extraText: string;
  visibility: Visibility;
  contentId?: string; // khi sửa bài, để không so trùng với chính nó
};

export type ModerationDecision = { decision: "PUBLISH" } | { decision: "HOLD"; reasons: string[] };
export type Filter = (ctx: ModerationCtx) => Promise<string | null>;

const fullText = (c: ModerationCtx) => `${c.title}\n${c.body}\n${c.extraText}`;
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const countLinks = (s: string) => (s.match(/https?:\/\/|www\./gi) ?? []).length;

export const bannedWordsFilter: Filter = async (ctx) => {
  const text = normalize(fullText(ctx));
  const hit = BANNED_WORDS.find((w) => text.includes(w.toLowerCase()));
  return hit ? "Chứa từ ngữ bị cấm" : null;
};

export const linkFilter: Filter = async (ctx) => {
  const n = countLinks(fullText(ctx));
  if (isNewAccount(ctx.author) && n > 0) return "Tài khoản mới đăng liên kết";
  if (n > 3) return "Quá nhiều liên kết";
  return null;
};

export const duplicateFilter: Filter = async (ctx) => {
  const key = normalize(`${ctx.title}\n${ctx.body}`);
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const recent = await prisma.content.findMany({
    where: { visibility: "PUBLIC", createdAt: { gte: since }, id: ctx.contentId ? { not: ctx.contentId } : undefined, title: { equals: ctx.title.trim(), mode: "insensitive" } },
    select: { title: true, body: true },
  });
  return recent.some((r) => normalize(`${r.title}\n${r.body}`) === key) ? "Nội dung trùng lặp" : null;
};

export const restrictedUserFilter: Filter = async (ctx) =>
  ctx.author.status === "RESTRICTED" ? "Tài khoản đang bị hạn chế" : null;

export const FILTERS: Filter[] = [restrictedUserFilter, bannedWordsFilter, linkFilter, duplicateFilter];

/** Chỉ kiểm duyệt nội dung PUBLIC; PRIVATE / UNLISTED luôn được đăng. */
export async function moderate(ctx: ModerationCtx): Promise<ModerationDecision> {
  if (ctx.visibility !== "PUBLIC") return { decision: "PUBLISH" };
  const reasons: string[] = [];
  for (const f of FILTERS) {
    const r = await f(ctx);
    if (r) reasons.push(r);
  }
  return reasons.length ? { decision: "HOLD", reasons } : { decision: "PUBLISH" };
}
