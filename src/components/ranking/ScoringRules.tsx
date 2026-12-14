import { RANKING } from "@/server/ranking/rules";

export function ScoringRules({ scope = "public" }: { scope?: "public" | "class" }) {
  return (
    <details className="rules">
      <summary>Điểm được tính thế nào?</summary>
      <ul>
        <li>Mỗi đề chỉ tính <strong>lượt làm tốt nhất</strong>. Làm lại nhiều lần không cộng dồn.</li>
        <li>Đề tự tạo và bộ từ vựng tự tạo <strong>không</strong> tính điểm cho chính bạn.</li>
        <li>Điểm đề = tỉ lệ đúng × {RANKING.QUESTION_WEIGHT} × số câu (tối đa {RANKING.MAX_WEIGHTED_QUESTIONS} câu, nên mỗi đề tối đa {RANKING.QUESTION_WEIGHT * RANKING.MAX_WEIGHTED_QUESTIONS} điểm).</li>
        <li>Mỗi từ vựng nhớ đúng được 1 điểm mỗi ngày, tối đa <strong>{RANKING.VOCAB_DAILY_CAP} điểm từ vựng mỗi ngày</strong>.</li>
        <li>Lượt nộp trễ hoặc chưa nộp không được tính.</li>
        {scope === "public" ? (
          <>
            <li>Chỉ đề công khai có <strong>từ {RANKING.MIN_QUESTIONS_PUBLIC} câu</strong> trở lên mới lên bảng.</li>
            <li>Điểm đề của cùng một tác giả cộng lại tối đa {RANKING.PER_AUTHOR_CAP} điểm.</li>
          </>
        ) : (
          <li>Bảng lớp chỉ tính tài liệu của lớp và nội dung được giao cho lớp.</li>
        )}
        <li>Tuần bắt đầu vào thứ Hai, 00:00 giờ Việt Nam.</li>
      </ul>
    </details>
  );
}
