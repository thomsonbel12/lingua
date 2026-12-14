import type { Metadata, Viewport } from "next";
import "./globals.css";
import { t } from "@/i18n/vi";
import { Header } from "@/components/shell/Header";
import { Footer } from "@/components/shell/Footer";
import { MobileNav } from "@/components/shell/MobileNav";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: { default: "Lingua: học ngoại ngữ cùng nhau", template: "%s | Lingua" },
  description: "Đăng bài, chia sẻ từ vựng và học ngoại ngữ cùng cộng đồng.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f2f6f3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <a href="#main" className="skip-link">{t("skipToContent")}</a>
        <ToastProvider>
          <Header />
          <main id="main" className="page">{children}</main>
          <Footer />
          <MobileNav />
        </ToastProvider>
      </body>
    </html>
  );
}
