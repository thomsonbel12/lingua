import { describe, it, expect, beforeAll } from "vitest";
import { prisma } from "@/server/db";
import { resetDb } from "./helpers/db";
import { getLeaderboard, type Scope } from "@/server/ranking/leaderboard";
import { mkLang } from "./helpers/ranking";

const LIMIT_MS = 1500;
let langId = "", classId = "";

beforeAll(async () => {
  await resetDb();
  const ja = await mkLang("ja"); langId = ja.id;
  await prisma.$executeRawUnsafe(`
    INSERT INTO "User" ("id","email","passwordHash","displayName","updatedAt")
    SELECT 'u'||n, 'u'||n||'@perf.test', 'x', 'Người dùng '||lpad(n::text,5,'0'), NOW() FROM generate_series(1,2000) n`).catch(async () => {
    // Bảng User có thể không có updatedAt: thử lại không có cột đó.
    await prisma.$executeRawUnsafe(`
      INSERT INTO "User" ("id","email","passwordHash","displayName")
      SELECT 'u'||n, 'u'||n||'@perf.test', 'x', 'Người dùng '||lpad(n::text,5,'0') FROM generate_series(1,2000) n`);
  });
  await prisma.$executeRawUnsafe(`
    INSERT INTO "Content" ("id","type","title","languageId","authorId","visibility","status","updatedAt")
    SELECT 'e'||n, 'EXAM', 'Đề '||n, '${ja.id}', 'u'||(1 + n % 50), 'PUBLIC', 'PUBLISHED', NOW() FROM generate_series(1,1000) n`);
  await prisma.$executeRawUnsafe(`
    INSERT INTO "Attempt" ("id","contentId","userId","status","questions","score","maxScore","submittedAt")
    SELECT 'a'||n, 'e'||(1 + (n*7) % 1000), 'u'||(1 + n % 2000), 'SUBMITTED',
           (SELECT jsonb_agg(jsonb_build_object('id', k)) FROM generate_series(1,10) k), (n % 11), 10,
           NOW() - ((n % 60) || ' days')::interval - ((n % 24) || ' hours')::interval
    FROM generate_series(1,40000) n`);
  await prisma.$executeRawUnsafe(`
    INSERT INTO "Content" ("id","type","title","languageId","authorId","visibility","status","updatedAt")
    SELECT 'v'||n, 'VOCAB_SET', 'Bộ '||n, '${ja.id}', 'u'||(1 + n % 50), 'PUBLIC', 'PUBLISHED', NOW() FROM generate_series(1,1000) n`);
  await prisma.$executeRawUnsafe(`
    INSERT INTO "VocabItem" ("id","contentId","position","term","meaning")
    SELECT 'i'||n, 'v'||(1 + n % 1000), n / 1000, 't'||n, 'm'||n FROM generate_series(1,5000) n`);
  await prisma.$executeRawUnsafe(`
    INSERT INTO "VocabReview" ("id","userId","vocabItemId","kind","correct","createdAt")
    SELECT 'r'||n, 'u'||(1 + n % 2000), 'i'||(1 + (n*13) % 5000), 'CARD', (n % 5 <> 0), NOW() - ((n % 60) || ' days')::interval - ((n % 1440) || ' minutes')::interval
    FROM generate_series(1,80000) n`);
  const cls = await prisma.classroom.create({ data: { name: "Lớp lớn", languageId: ja.id, ownerId: "u1", visibility: "PUBLIC" } });
  classId = cls.id;
  await prisma.classMember.createMany({ data: Array.from({ length: 500 }, (_, i) => ({ classId, userId: `u${i + 2}`, role: "MEMBER" as const })) });
  // Một phần nội dung gán cho lớp để bảng lớp có việc làm.
  await prisma.$executeRawUnsafe(`INSERT INTO "Assignment" ("id","classId","contentId") SELECT 'g'||n, '${classId}', 'e'||n FROM generate_series(1,200) n`);
  await prisma.$executeRawUnsafe(`ANALYZE`);
}, 300_000);

async function timed(label: string, scope: Scope, period: "WEEK" | "ALL") {
  await getLeaderboard({ scope, period, viewerId: "u900", limit: 50 }); // khởi động
  const t0 = performance.now();
  const board = await getLeaderboard({ scope, period, viewerId: "u900", limit: 50 });
  const ms = Math.round(performance.now() - t0);
  console.log(`[perf] ${label}: ${ms} ms (total ${board.total})`);
  return { board, ms };
}

describe("hiệu năng bảng xếp hạng (2.000 người, 40.000 lượt làm, 80.000 phản hồi từ vựng)", () => {
  const cases: [string, () => Scope, "WEEK" | "ALL"][] = [
    ["GLOBAL/ALL", () => ({ kind: "GLOBAL" }), "ALL"],
    ["GLOBAL/WEEK", () => ({ kind: "GLOBAL" }), "WEEK"],
    ["LANGUAGE/ALL", () => ({ kind: "LANGUAGE", languageId: langId }), "ALL"],
    ["CLASS(500)/ALL", () => ({ kind: "CLASS", classId }), "ALL"],
  ];
  it.each(cases)("%s dưới 1.500 ms, tối đa 50 dòng, hạng tăng dần, total đúng", async (label, scope, period) => {
    const { board, ms } = await timed(label, scope(), period);
    expect(ms).toBeLessThan(LIMIT_MS);
    expect(board.rows.length).toBeLessThanOrEqual(50);
    expect(board.total).toBeGreaterThan(0);
    const ranks = board.rows.map((r) => r.rank);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    if (label === "GLOBAL/ALL") {
      const [{ n }] = await prisma.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*) AS n FROM "User"`;
      expect(board.total).toBeLessThanOrEqual(Number(n));
      expect(board.rows[0].points).toBeGreaterThan(0);
    }
  }, 120_000);
});
