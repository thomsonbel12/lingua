import { Prisma, type User } from "@prisma/client";
import { prisma } from "@/server/db";
import { RANKING } from "./rules";
import { periodStart, type Period } from "./period";
import { getClassForViewer } from "@/server/classes/service";

export type Scope = { kind: "GLOBAL" } | { kind: "LANGUAGE"; languageId: string } | { kind: "CLASS"; classId: string };
export type LeaderboardRow = { rank: number; userId: string; displayName: string; points: number; examPoints: number; vocabPoints: number };
export type Leaderboard = { rows: LeaderboardRow[]; me: LeaderboardRow | null; total: number };
export type LeaderboardOpts = { scope: Scope; period: Period; viewerId?: string | null; limit?: number; now?: Date };

type Raw = { rank: bigint; userId: string; displayName: string; points: bigint; examPoints: bigint; vocabPoints: bigint; total: bigint; rn: bigint };

const clampLimit = (n: number | undefined) => Math.min(100, Math.max(1, Math.floor(n ?? 50)));

/** Điều kiện nội dung được tính điểm theo phạm vi. `c` là bảng Content. */
function contentFilter(scope: Scope): Prisma.Sql {
  if (scope.kind === "CLASS") {
    return Prisma.sql`c."status" = 'PUBLISHED' AND (c."classId" = ${scope.classId} OR EXISTS (SELECT 1 FROM "Assignment" asg WHERE asg."classId" = ${scope.classId} AND asg."contentId" = c."id"))`;
  }
  const lang = scope.kind === "LANGUAGE" ? Prisma.sql`AND c."languageId" = ${scope.languageId}` : Prisma.empty;
  return Prisma.sql`c."status" = 'PUBLISHED' AND c."visibility" = 'PUBLIC' AND c."classId" IS NULL ${lang}`;
}

export async function getLeaderboard(opts: LeaderboardOpts): Promise<Leaderboard> {
  const { scope, period } = opts;
  const now = opts.now ?? new Date();
  const limit = clampLimit(opts.limit);
  const since = periodStart(period, now);
  const isClass = scope.kind === "CLASS";
  const sinceAttempt = since ? Prisma.sql`AND a."submittedAt" >= ${since}` : Prisma.empty;
  const sinceReview = since ? Prisma.sql`AND r."createdAt" >= ${since}` : Prisma.empty;
  const threshold = isClass ? Prisma.sql`` : Prisma.sql`AND jsonb_array_length(a."questions") >= ${RANKING.MIN_QUESTIONS_PUBLIC}`;
  const members = isClass ? Prisma.sql`AND a."userId" IN (SELECT m."userId" FROM "ClassMember" m WHERE m."classId" = ${scope.kind === "CLASS" ? scope.classId : ""})` : Prisma.empty;
  const vMembers = isClass ? Prisma.sql`AND r."userId" IN (SELECT m."userId" FROM "ClassMember" m WHERE m."classId" = ${scope.kind === "CLASS" ? scope.classId : ""})` : Prisma.empty;
  // Trần theo tác giả chỉ áp dụng cho bảng công khai.
  const authorCap = isClass ? Prisma.sql`SUM(pts)` : Prisma.sql`LEAST(SUM(pts), ${RANKING.PER_AUTHOR_CAP})`;
  const viewer = opts.viewerId ?? null;

  const rows = await prisma.$queryRaw<Raw[]>(Prisma.sql`
    WITH best AS (
      SELECT DISTINCT ON (a."userId", a."contentId")
        a."userId", c."authorId",
        ROUND(LEAST(a."score"::numeric / a."maxScore", 1) * ${RANKING.QUESTION_WEIGHT} * LEAST(jsonb_array_length(a."questions"), ${RANKING.MAX_WEIGHTED_QUESTIONS}))::int AS pts
      FROM "Attempt" a
      JOIN "Content" c ON c."id" = a."contentId"
      WHERE a."status" = 'SUBMITTED' AND a."late" = false AND a."maxScore" > 0 AND a."submittedAt" IS NOT NULL
        AND c."type" = 'EXAM' AND c."authorId" <> a."userId" AND ${contentFilter(scope)}
        ${threshold} ${sinceAttempt} ${members}
      ORDER BY a."userId", a."contentId", (a."score"::numeric / a."maxScore") DESC, a."submittedAt" ASC
    ),
    exam AS (
      SELECT "userId", SUM(capped)::int AS pts FROM (
        SELECT "userId", "authorId", ${authorCap}::int AS capped FROM best GROUP BY "userId", "authorId"
      ) x GROUP BY "userId"
    ),
    daily AS (
      SELECT r."userId", ((r."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${RANKING.TZ})::date AS day, COUNT(DISTINCT r."vocabItemId")::int AS n
      FROM "VocabReview" r
      JOIN "VocabItem" vi ON vi."id" = r."vocabItemId"
      JOIN "Content" c ON c."id" = vi."contentId"
      WHERE r."correct" = true AND c."authorId" <> r."userId" AND ${contentFilter(scope)} ${sinceReview} ${vMembers}
      GROUP BY r."userId", day
    ),
    vocab AS (
      SELECT "userId", SUM(LEAST(n, ${RANKING.VOCAB_DAILY_CAP}))::int AS pts FROM daily GROUP BY "userId"
    ),
    scored AS (
      SELECT u."id" AS "userId", u."displayName",
             COALESCE(e.pts, 0) AS "examPoints", COALESCE(v.pts, 0) AS "vocabPoints",
             COALESCE(e.pts, 0) + COALESCE(v.pts, 0) AS points
      FROM "User" u
      LEFT JOIN exam e ON e."userId" = u."id"
      LEFT JOIN vocab v ON v."userId" = u."id"
      WHERE u."status" = 'ACTIVE' AND COALESCE(e.pts, 0) + COALESCE(v.pts, 0) > 0
    ),
    ranked AS (
      SELECT s.*, RANK() OVER (ORDER BY points DESC) AS rank,
             ROW_NUMBER() OVER (ORDER BY points DESC, "displayName" ASC, "userId" ASC) AS rn,
             COUNT(*) OVER () AS total
      FROM scored s
    )
    SELECT * FROM ranked WHERE rn <= ${limit} OR "userId" = ${viewer}
    ORDER BY rn
  `);

  const toRow = (r: Raw): LeaderboardRow => ({ rank: Number(r.rank), userId: r.userId, displayName: r.displayName, points: Number(r.points), examPoints: Number(r.examPoints), vocabPoints: Number(r.vocabPoints) });
  const page = rows.filter((r) => Number(r.rn) <= limit).map(toRow);
  const meRaw = viewer ? rows.find((r) => r.userId === viewer) : undefined;
  return { rows: page, me: meRaw ? toRow(meRaw) : null, total: rows.length ? Number(rows[0].total) : 0 };
}

/** Bảng của lớp; null khi lớp không tồn tại hoặc người xem không xem được lớp (cùng quy tắc với trang lớp). */
export async function getClassLeaderboard(viewer: User | null, classId: string, period: Period, opts: { limit?: number; now?: Date } = {}): Promise<Leaderboard | null> {
  if (!(await getClassForViewer(viewer, classId))) return null;
  return getLeaderboard({ scope: { kind: "CLASS", classId }, period, viewerId: viewer?.id ?? null, ...opts });
}

export type RankSummary = { allTime: { points: number; rank: number | null }; week: { points: number; rank: number | null } };

/** Điểm và hạng toàn trang của một người (dùng cho trang hồ sơ). */
export async function getRankSummary(userId: string, now: Date = new Date()): Promise<RankSummary> {
  const one = async (period: Period) => {
    const { me } = await getLeaderboard({ scope: { kind: "GLOBAL" }, period, viewerId: userId, limit: 1, now });
    return { points: me?.points ?? 0, rank: me?.rank ?? null };
  };
  const [allTime, week] = await Promise.all([one("ALL"), one("WEEK")]);
  return { allTime, week };
}
