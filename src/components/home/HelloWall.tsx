import Link from "next/link";
import { t } from "@/i18n/vi";

type Hello = { text: string; name: string; code: string; size: string; dir?: "rtl" };
const WORDS: Hello[] = [
  { text: "こんにちは", name: "Tiếng Nhật", code: "ja", size: "var(--step-3)" },
  { text: "Hello", name: "Tiếng Anh", code: "en", size: "var(--step-2)" },
  { text: "안녕하세요", name: "Tiếng Hàn", code: "ko", size: "var(--step-2)" },
  { text: "你好", name: "Tiếng Trung", code: "zh", size: "var(--step-3)" },
  { text: "Bonjour", name: "Tiếng Pháp", code: "fr", size: "var(--step-1)" },
  { text: "مرحبا", name: "Tiếng Ả Rập", code: "ar", size: "var(--step-2)", dir: "rtl" },
  { text: "Hallo", name: "Tiếng Đức", code: "de", size: "var(--step-1)" },
  { text: "สวัสดี", name: "Tiếng Thái", code: "th", size: "var(--step-3)" },
  { text: "Hola", name: "Tiếng Tây Ban Nha", code: "es", size: "var(--step-1)" },
  { text: "Привет", name: "Tiếng Nga", code: "ru", size: "var(--step-2)" },
  { text: "Ciao", name: "Tiếng Ý", code: "it", size: "var(--step-1)" },
  { text: "Olá", name: "Tiếng Bồ Đào Nha", code: "pt", size: "var(--step-2)" },
];

export function HelloWall() {
  return (
    <section className="hello" aria-labelledby="hello-title">
      <div className="hello__intro">
        <h1 id="hello-title">{t("heroTitle")}</h1>
        <p>{t("heroHint")}</p>
      </div>
      <ul className="hello__wall">
        {WORDS.map((w) => (
          <li key={w.code}>
            <Link href={`/kham-pha?ngon-ngu=${w.code}`} className="hello__word" style={{ ["--w-size" as string]: w.size }} lang={w.code} dir={w.dir}>
              {w.text}
              <small lang="vi" dir="ltr">{w.name}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
