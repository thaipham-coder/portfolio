import {
  Briefcase,
  FolderGit2,
  FlaskConical,
  GraduationCap,
  Mail,
  NotebookPen,
  User,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/**
 * Dữ liệu CHỈ để trình bày (avatar, roles, socials, nhãn, kỹ năng).
 * Không đặt vào `data/profile.ts`: type ở đó được agent tools đọc, và agent
 * phải giữ nguyên hành vi.
 */

export const SITE = {
  firstName: 'Thái',
  avatar: '/images/avatar.png',
  roles: ['Phát triển web', 'SEO & hiệu suất', 'AI & LLM', 'Vận hành hạ tầng'],
  socials: [
    { label: 'GitHub', href: 'https://github.com/thaipham-coder', icon: 'github' },
    { label: 'X', href: 'https://x.com/hongthai_dev', icon: 'x' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/thaipham-coder', icon: 'linkedin' },
    { label: 'Facebook', href: 'https://web.facebook.com/dev.thaipham', icon: 'facebook' },
  ],
} as const;

export type SocialIcon = (typeof SITE.socials)[number]['icon'];

/** Nhãn loại việc hiện trên card kinh nghiệm, theo công ty. */
export const EXPERIENCE_BADGES: Readonly<Record<string, string>> = {
  D2DHOME: 'Toàn thời gian',
  Singita: 'Từ xa',
  BFI: 'Toàn thời gian',
};

export const SITE_SECTIONS = [
  { id: 'about', label: 'Giới thiệu', icon: User },
  { id: 'experience', label: 'Kinh nghiệm', icon: Briefcase },
  { id: 'projects', label: 'Dự án', icon: FolderGit2 },
  { id: 'blog', label: 'Blog', icon: NotebookPen },
  { id: 'research', label: 'Nghiên cứu', icon: FlaskConical },
  { id: 'education', label: 'Học vấn & chứng chỉ', icon: GraduationCap },
  { id: 'skills', label: 'Kỹ năng', icon: Wrench },
  { id: 'contact', label: 'Liên hệ', icon: Mail },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon }[];

export type SiteSectionId = (typeof SITE_SECTIONS)[number]['id'];

export const SKILL_GROUPS = [
  { group: 'Front-end', skills: ['HTML5', 'CSS3', 'SASS', 'JavaScript'] },
  { group: 'Nền tảng & framework', skills: ['Next.js', 'React', 'Tailwind CSS', 'shadcn/ui'] },
  { group: 'SEO & hiệu suất', skills: ['Technical SEO', 'SEO On-page', 'Core Web Vitals'] },
  { group: 'Vận hành & hạ tầng', skills: ['Hosting & server', 'Sao lưu & phục hồi', 'SSL & bảo mật'] },
  { group: 'AI & nội dung', skills: ['ChatGPT', 'Claude', 'Gemini'] },
  { group: 'Công cụ & triển khai', skills: ['Notion', 'GitHub Actions', 'Vercel', 'Cal.com', 'Figma'] },
] as const;

export type SkillInfo = {
  /** nó là gì, 1–2 câu */
  what: string;
  /** người ta còn dùng nó để làm gì */
  uses: string;
  href?: string;
  linkLabel?: string;
};

export const SKILL_INFO: Record<string, SkillInfo> = {
  HTML5: {
    what: 'Ngôn ngữ đánh dấu nền tảng của mọi trang web: cấu trúc nội dung, form và ngữ nghĩa cho trình duyệt lẫn công cụ tìm kiếm.',
    uses: 'Mọi website, email HTML, ứng dụng web.',
    href: 'https://developer.mozilla.org/docs/Web/HTML',
    linkLabel: 'developer.mozilla.org',
  },
  CSS3: {
    what: 'Định dạng giao diện: bố cục, màu sắc, chữ, hiệu ứng và responsive cho mọi kích thước màn hình.',
    uses: 'Mọi giao diện web, design system, animation.',
    href: 'https://developer.mozilla.org/docs/Web/CSS',
    linkLabel: 'developer.mozilla.org',
  },
  SASS: {
    what: 'Ngôn ngữ tiền xử lý CSS với biến, mixin và nesting, giúp style lớn dễ tổ chức và bảo trì hơn.',
    uses: 'Dự án front-end nhiều component.',
    href: 'https://sass-lang.com',
    linkLabel: 'sass-lang.com',
  },
  JavaScript: {
    what: 'Ngôn ngữ lập trình chạy trong trình duyệt: tương tác, xử lý dữ liệu và mọi hành vi động của trang.',
    uses: 'Web app, hiệu ứng, gọi API.',
    href: 'https://developer.mozilla.org/docs/Web/JavaScript',
    linkLabel: 'developer.mozilla.org',
  },
  'Next.js': {
    what: 'Framework React của Vercel: routing, render phía server và tối ưu hiệu suất sẵn có.',
    uses: 'Website doanh nghiệp, portfolio, blog.',
    href: 'https://nextjs.org',
    linkLabel: 'nextjs.org',
  },
  React: {
    what: 'Thư viện UI của Meta: chia giao diện thành component có state và cập nhật mượt.',
    uses: 'Web app tương tác, dashboard, chat.',
    href: 'https://react.dev',
    linkLabel: 'react.dev',
  },
  'Tailwind CSS': {
    what: 'Utility-first CSS: dựng giao diện bằng các class nhỏ, nhanh và nhất quán.',
    uses: 'Design system, mọi loại giao diện.',
    href: 'https://tailwindcss.com',
    linkLabel: 'tailwindcss.com',
  },
  'shadcn/ui': {
    what: 'Bộ component UI mã nguồn mở đặt trên nền Base UI: bạn sở hữu code và tuỳ biến thoải mái.',
    uses: 'Design system, dashboard, giao diện chat.',
    href: 'https://ui.shadcn.com',
    linkLabel: 'ui.shadcn.com',
  },
  'Technical SEO': {
    what: 'Tối ưu những gì máy tìm kiếm đọc được: cấu trúc site, sitemap, robots, dữ liệu có cấu trúc và tốc độ tải.',
    uses: 'Website doanh nghiệp, thương mại điện tử.',
    href: 'https://developers.google.com/search/docs',
    linkLabel: 'developers.google.com',
  },
  'SEO On-page': {
    what: 'Tối ưu từng trang: tiêu đề, mô tả, heading, internal link và nội dung theo ý định tìm kiếm.',
    uses: 'Mọi website cần thứ hạng trên Google.',
    href: 'https://developers.google.com/search/docs',
    linkLabel: 'developers.google.com',
  },
  'Core Web Vitals': {
    what: 'Bộ chỉ số Google dùng đo trải nghiệm tải trang: tốc độ, độ phản hồi và độ ổn định bố cục.',
    uses: 'Chấm điểm hiệu suất, cải thiện thứ hạng.',
    href: 'https://web.dev/vitals',
    linkLabel: 'web.dev',
  },
  'Hosting & server': {
    what: 'Thuê, cấu hình và vận hành máy chủ cho website: domain, DNS, môi trường triển khai, theo dõi tài nguyên.',
    uses: 'Duy trì website hoạt động 24/7.',
  },
  'Sao lưu & phục hồi': {
    what: 'Sao lưu dữ liệu định kỳ kèm quy trình khôi phục khi sự cố, để không mất nội dung.',
    uses: 'An toàn dữ liệu trước lỗi máy chủ hay thao tác nhầm.',
  },
  'SSL & bảo mật': {
    what: 'Cài chứng chỉ HTTPS, cập nhật bản vá và phòng chống mã độc cho website.',
    uses: 'Bảo vệ dữ liệu người truy cập và uy tín tên miền.',
  },
  ChatGPT: {
    what: 'Chatbot của OpenAI, dùng để nghiên cứu, viết và kiểm tra nội dung.',
    uses: 'Nghiên cứu từ khoá, mô tả sản phẩm, nháp nội dung.',
    href: 'https://chatgpt.com',
    linkLabel: 'chatgpt.com',
  },
  Claude: {
    what: 'Trợ lý AI của Anthropic, mạnh về đọc hiểu tài liệu dài và viết có ngữ cảnh.',
    uses: 'Biên tập nội dung, phân tích tài liệu.',
    href: 'https://claude.ai',
    linkLabel: 'claude.ai',
  },
  Gemini: {
    what: 'Mô hình AI đa năng của Google, tích hợp tốt với hệ sinh thái Google.',
    uses: 'Nghiên cứu, tóm tắt, lên ý tưởng.',
    href: 'https://gemini.google.com',
    linkLabel: 'gemini.google.com',
  },
  Notion: {
    what: 'Không gian ghi chú và quản lý nội dung: nơi blog của site này được viết và đồng bộ về repo.',
    uses: 'Blog, tài liệu, quản lý công việc.',
    href: 'https://www.notion.com',
    linkLabel: 'notion.com',
  },
  'GitHub Actions': {
    what: 'CI/CD của GitHub: tự động chạy test, build và deploy mỗi khi push code.',
    uses: 'Tự động hoá triển khai website.',
    href: 'https://github.com/features/actions',
    linkLabel: 'github.com',
  },
  Vercel: {
    what: 'Nền tảng triển khai website: push code là build và phát hành toàn cầu.',
    uses: 'Hosting Next.js, preview từng nhánh.',
    href: 'https://vercel.com',
    linkLabel: 'vercel.com',
  },
  'Cal.com': {
    what: 'Lịch hẹn mã nguồn mở: đồng bộ khung giờ trống và nhận đặt lịch.',
    uses: 'Đặt lịch trò chuyện 30 phút.',
    href: 'https://cal.com',
    linkLabel: 'cal.com',
  },
  Figma: {
    what: 'Công cụ thiết kế giao diện cộng tác thời gian thực: wireframe, design system, bàn giao cho dev.',
    uses: 'Wireframe, UI/UX, prototype.',
    href: 'https://www.figma.com',
    linkLabel: 'figma.com',
  },
};
