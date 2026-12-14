/** Chỉ cho phép chuyển hướng tới đường dẫn nội bộ; mọi thứ khác về trang chủ. */
export function safeNext(path: string | null | undefined): string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return "/";
  if (/[\\\u0000-\u001f]/.test(path)) return "/";
  return path;
}
