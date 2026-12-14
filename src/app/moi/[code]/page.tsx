import type { Metadata } from "next";
import { getCurrentUser } from "@/server/auth/session";
import { getClassRole } from "@/server/classes/access";
import { previewInvite } from "@/server/classes/service";
import { Button, ButtonLink } from "@/components/ui/Button";
import { joinByInviteAction } from "@/app/lop/actions";

export const metadata: Metadata = { title: "Lời mời vào lớp", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [user, preview] = await Promise.all([getCurrentUser(), previewInvite(code)]);
  if (!preview) {
    return (
      <div className="empty">
        <h1>Link mời không còn hiệu lực</h1>
        <p>Link này đã bị chủ lớp đổi hoặc không đúng. Hãy xin chủ lớp một link mới.</p>
        <ButtonLink href="/lop">Xem các lớp công khai</ButtonLink>
      </div>
    );
  }
  const role = await getClassRole(user, preview.id);
  const next = encodeURIComponent(`/moi/${code}`);
  return (
    <div className="invite-page stack">
      <p className="content-page__by">Bạn được mời vào lớp</p>
      <h1>{preview.name}</h1>
      <p>Chủ lớp: {preview.ownerName} · {preview.memberCount} thành viên</p>
      {!user ? (
        <div className="content-page__actions">
          <ButtonLink href={`/dang-nhap?next=${next}`} variant="primary">Đăng nhập</ButtonLink>
          <ButtonLink href={`/dang-ky?next=${next}`}>Đăng ký</ButtonLink>
        </div>
      ) : role ? (
        <div><ButtonLink href={`/lop/${preview.id}`} variant="primary">Vào lớp</ButtonLink></div>
      ) : (
        <form action={joinByInviteAction.bind(null, code)}><Button type="submit" variant="primary">Tham gia lớp</Button></form>
      )}
    </div>
  );
}
