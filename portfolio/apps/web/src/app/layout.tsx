import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Container } from "@thaipham-coder/ui/components/Container";
import { ConfirmProvider } from "@/agent/confirm";
import { WebMcpRegistrar } from "@/agent/register-webmcp";
import { AgentConsole } from "@/components/agent-console";
import { SiteNavBridge } from "@/components/site-nav-bridge";
import { ThemeBridge } from "@/components/theme-bridge";
import { ThemeProvider } from "@/components/theme-provider";
import { NAV_ITEMS } from "@/lib/navigation";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider>
          <ConfirmProvider>
            <Container className="flex flex-1 flex-col pb-24">{children}</Container>
            <SiteNavBridge items={NAV_ITEMS} />
            <ThemeBridge />
            <WebMcpRegistrar />
            <AgentConsole />
          </ConfirmProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
