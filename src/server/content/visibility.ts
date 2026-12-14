import type { Content, User } from "@prisma/client";

type ViewerLike = Pick<User, "id" | "role"> | null;
type ContentLike = Pick<Content, "authorId" | "visibility" | "status">;

/** Quy tắc xem nội dung. `direct` = người xem mở bằng đường dẫn trực tiếp. */
export function canView(content: ContentLike, viewer: ViewerLike, opts: { direct?: boolean } = {}): boolean {
  if (viewer && (viewer.id === content.authorId || viewer.role === "ADMIN")) return true;
  if (content.status !== "PUBLISHED") return false;
  if (content.visibility === "PUBLIC") return true;
  if (content.visibility === "UNLISTED") return opts.direct === true;
  return false;
}
