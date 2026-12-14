import { describe, it, expect } from "vitest";
import { prisma } from "@/server/db";

describe("smoke", () => {
  it("kết nối được cơ sở dữ liệu", async () => {
    const rows = await prisma.$queryRaw<{ ok: number }[]>`select 1 as ok`;
    expect(Number(rows[0].ok)).toBe(1);
  });
});
