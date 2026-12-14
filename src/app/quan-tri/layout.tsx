import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") notFound();
  return (
    <div className="stack">
      <nav className="chips" aria-label="Quản trị">
        <Link className="chip" href="/quan-tri/hang-cho">Hàng chờ duyệt</Link>
        <Link className="chip" href="/quan-tri/ngon-ngu">Ngôn ngữ đề xuất</Link>
        <Link className="chip" href="/quan-tri/nguoi-dung">Người dùng</Link>
      </nav>
      {children}
    </div>
  );
}
