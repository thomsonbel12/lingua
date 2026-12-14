import { describe, it, expect, beforeEach } from "vitest";
import type { Language, User } from "@prisma/client";
import { resetDb } from "./helpers/db";
import { getRankSummary } from "@/server/ranking/leaderboard";
import { NOW, DAY, HOUR, mkUser, mkLang, mkExam, mkAttempt } from "./helpers/ranking";

let ja: Language, author: User;
beforeEach(async () => { await resetDb(); ja = await mkLang("ja"); author = await mkUser("Tác giả"); });

describe("getRankSummary", () => {
  it("tuần trước 25 điểm + tuần này 10 điểm: tất cả = 35, tuần = 10, hạng theo từng bảng", async () => {
    const me = await mkUser("Tôi"); const top = await mkUser("Top"); const mid = await mkUser("Giữa");
    const e1 = await mkExam({ authorId: author.id, languageId: ja.id }); const e2 = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: me.id, examId: e1.id, score: 5, submittedAt: new Date(NOW.getTime() - 10 * DAY) });
    await mkAttempt({ userId: me.id, examId: e2.id, score: 2, submittedAt: new Date(NOW.getTime() - HOUR) });
    await mkAttempt({ userId: top.id, examId: e1.id, score: 5, submittedAt: new Date(NOW.getTime() - HOUR) });
    await mkAttempt({ userId: top.id, examId: e2.id, score: 5, submittedAt: new Date(NOW.getTime() - HOUR) });
    await mkAttempt({ userId: mid.id, examId: e2.id, score: 4, submittedAt: new Date(NOW.getTime() - HOUR) });
    expect(await getRankSummary(me.id, NOW)).toEqual({ allTime: { points: 35, rank: 2 }, week: { points: 10, rank: 3 } });
  });

  it("người mới chưa làm gì và người bị khóa: 0 điểm, không có hạng", async () => {
    const fresh = await mkUser("Mới"); const banned = await mkUser("Khóa", { status: "BANNED" });
    const e = await mkExam({ authorId: author.id, languageId: ja.id });
    await mkAttempt({ userId: banned.id, examId: e.id, score: 5 });
    const empty = { allTime: { points: 0, rank: null }, week: { points: 0, rank: null } };
    expect(await getRankSummary(fresh.id, NOW)).toEqual(empty);
    expect(await getRankSummary(banned.id, NOW)).toEqual(empty);
  });
});
