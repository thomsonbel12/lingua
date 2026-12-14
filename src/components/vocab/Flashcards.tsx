"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { recordReviewAction } from "@/app/c/ontap-actions";
import type { Card } from "@/server/vocab/review";

export function Flashcards({ setId, cards, moreAvailable }: { setId: string; cards: Card[]; moreAvailable: boolean }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [forgot, setForgot] = useState(0);
  const done = i >= cards.length;
  const card = cards[i];

  const answer = useCallback((remembered: boolean) => {
    if (!card) return;
    // Chuyển thẻ ngay, lưu nền: các lần lưu chạy tuần tự nên không mất lượt bấm nhanh.
    setPending((n) => n + 1);
    if (!remembered) setForgot((n) => n + 1);
    setFlipped(false); setI((x) => x + 1);
    recordReviewAction(card.vocabItemId, remembered).catch(() => setSaveError(true)).finally(() => setPending((n) => n - 1));
  }, [card]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (done) return;
      if (e.code === "Space" && !(t && t.tagName === "BUTTON" && t.dataset.flip === undefined)) { e.preventDefault(); setFlipped((f) => !f); }
      else if (flipped && e.key === "1") answer(false);
      else if (flipped && e.key === "2") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, flipped, answer]);

  if (cards.length === 0) {
    return (
      <div className="empty">
        <h2>Hết thẻ cần ôn</h2>
        <p>Các thẻ bạn đã nhớ sẽ quay lại đúng lúc cần ôn. Mai bạn thử mở lại nhé.</p>
        <Link className="btn btn--primary" href={`/c/${setId}`}>Về bộ từ vựng</Link>
      </div>
    );
  }

  if (done && pending > 0) return <p className="flash__progress" role="status">Đang lưu…</p>;

  if (done) {
    return (
      <div className="empty">
        {saveError && <p className="field__error" role="alert">Một số thẻ chưa lưu được. Hãy kiểm tra kết nối rồi ôn lại.</p>}
        <h2>Hôm nay bạn đã ôn {cards.length} thẻ</h2>
        <p>{forgot > 0 ? `${forgot} thẻ chưa nhớ sẽ hiện lại ngay khi bạn ôn tiếp.` : "Bạn nhớ hết các thẻ vừa rồi."}</p>
        <div className="result__actions" style={{ justifyContent: "center" }}>
          {(moreAvailable || forgot > 0) && <Button variant="primary" onClick={() => router.refresh()}>Ôn tiếp</Button>}
          <Link className="btn" href={`/c/${setId}`}>Về bộ từ vựng</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flash">
      <p className="flash__progress">Thẻ {i + 1}/{cards.length}{card.isNew && <span className="badge badge--marker">Từ mới</span>}</p>
      <button type="button" data-flip className={flipped ? "flash__card flash__card--back" : "flash__card"} onClick={() => setFlipped((f) => !f)} aria-label="Lật thẻ" aria-pressed={flipped}>
        {!flipped ? (
          <span className="flash__term" data-testid="card-term">{card.term}</span>
        ) : (
          <span className="flash__back">
            <span className="flash__meaning" data-testid="card-meaning">{card.meaning}</span>
            {card.pronunciation && <span className="flash__pron">{card.pronunciation}</span>}
            {card.example && <span className="flash__example">{card.example}</span>}
          </span>
        )}
      </button>
      {!flipped ? (
        <p className="field__hint flash__hint">Bấm vào thẻ hoặc nhấn Space để xem nghĩa</p>
      ) : (
        <div className="flash__rate">
          <Button onClick={() => answer(false)}>Chưa nhớ</Button>
          <Button variant="primary" onClick={() => answer(true)}>Đã nhớ</Button>
        </div>
      )}
      {flipped && <p className="field__hint flash__hint">Phím 1: chưa nhớ. Phím 2: đã nhớ.</p>}
    </div>
  );
}
