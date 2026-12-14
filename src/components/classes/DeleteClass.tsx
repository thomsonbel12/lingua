"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function DeleteClass({ action }: { action: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <Button type="button" variant="danger" onClick={() => setConfirming(true)}>Xóa lớp</Button>;
  return (
    <form action={action} className="stack" role="group" aria-label="Xác nhận xóa lớp">
      <p>Xóa lớp sẽ xóa luôn tài liệu, bài giao và kết quả của lớp. Không thể khôi phục.</p>
      <div className="row-actions">
        <Button type="submit" variant="danger">Xác nhận xóa lớp</Button>
        <Button type="button" onClick={() => setConfirming(false)}>Hủy</Button>
      </div>
    </form>
  );
}
