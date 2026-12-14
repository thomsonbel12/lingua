import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { prisma } from "@/server/db";
import { listLanguages } from "@/server/languages";
import { ClassForm } from "@/components/classes/ClassForm";
import { createClassAction } from "../actions";

export const metadata: Metadata = { title: "Tạo lớp" };
export const dynamic = "force-dynamic";

export default async function CreateClassPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap?next=%2Flop%2Ftao");
  const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { canCreatePrivateClass: true } });
  const languages = await listLanguages();
  return (
    <div className="stack">
      <h1>Tạo lớp</h1>
      <ClassForm languages={languages.map((l) => ({ id: l.id, name: l.name }))} canPrivate={fresh.canCreatePrivateClass} action={createClassAction} />
    </div>
  );
}
