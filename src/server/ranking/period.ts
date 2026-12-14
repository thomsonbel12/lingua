export type Period = "WEEK" | "ALL";

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

/** 00:00 thứ Hai gần nhất (giờ Việt Nam, UTC+7) tính bằng số học, không phụ thuộc múi giờ máy chủ. */
export function weekStart(now: Date): Date {
  const local = now.getTime() + VN_OFFSET_MS; // "đồng hồ tường" VN đọc như UTC
  const day = Math.floor(local / DAY_MS) * DAY_MS;
  const dow = new Date(day).getUTCDay(); // 0 = Chủ nhật
  const sinceMonday = (dow + 6) % 7;
  return new Date(day - sinceMonday * DAY_MS - VN_OFFSET_MS);
}

export function periodStart(period: Period, now: Date): Date | null {
  return period === "WEEK" ? weekStart(now) : null;
}
