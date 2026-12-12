import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Container } from "@thaipham-coder/ui/components/Container";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Phạm Hồng Thái — Web Development Specialist",
    template: "%s | Phạm Hồng Thái",
  },
  description:
    "Portfolio của Phạm Hồng Thái: 5 năm kinh nghiệm phát triển và tối ưu website, front-end, SEO, vận hành hosting và ứng dụng AI/LLM.",
};

const NAV_ITEMS = [
  { href: "/", label: "Trang chủ" },
  { href: "/experience", label: "Kinh nghiệm" },
  { href: "/blog", label: "Blog" },
  { href: "/book", label: "Đặt lịch" },
  { href: "/how-it-works", label: "Cách hoạt động" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <header className="border-b border-slate-200">
          <Container>
            <nav
              aria-label="Điều hướng chính"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 text-sm font-medium"
            >
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-slate-600 transition-colors hover:text-emerald-700"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </Container>
        </header>
        <Container className="flex flex-1 flex-col">{children}</Container>
      </body>
    </html>
  );
}
