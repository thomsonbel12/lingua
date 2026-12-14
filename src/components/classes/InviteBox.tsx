"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

export function InviteBox({ url }: { url: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    ref.current?.select();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard: ô chữ đã được chọn sẵn để người dùng tự sao chép.
    }
  };
  return (
    <div className="invite-box">
      <label className="field__label" htmlFor="invite-url">Link mời</label>
      <div className="search-row">
        <input id="invite-url" ref={ref} className="input" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
        <Button type="button" onClick={copy}>{copied ? "Đã chép" : "Sao chép"}</Button>
      </div>
    </div>
  );
}
