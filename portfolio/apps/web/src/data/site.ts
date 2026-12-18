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

import { asset } from './assets';

/**
 * Dữ liệu CHỈ để trình bày (avatar, roles, socials, nhãn, kỹ năng).
 * Không đặt vào `data/profile.ts`: type ở đó được agent tools đọc, và agent
 * phải giữ nguyên hành vi.
 */

export const SITE = {
  firstName: 'Thái',
  avatar: asset('avatar.png'),
  zaloQr: { src: asset('zalo-qr.jpg'), width: 840, height: 1280 },
  roles: ['Phát triển web', 'SEO & hiệu suất', 'AI & LLM', 'Vận hành hạ tầng'],
  socials: [
    { label: 'GitHub', href: 'https://github.com/thaipham-coder', icon: 'github' },
    { label: 'X', href: 'https://x.com/hongthai_dev', icon: 'x' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/thaipham-coder', icon: 'linkedin' },
    { label: 'Facebook', href: 'https://web.facebook.com/dev.thaipham', icon: 'facebook' },
  ],
} as const;

export type SocialIcon = (typeof SITE.socials)[number]['icon'];

export type Certification = {
  title: string;
  issuer: string;
  /** Ngày cấp dạng ISO (YYYY-MM-DD). */
  date: string;
  /** Trang xác thực trên Coursera. */
  href: string;
  /** Bản PDF gốc trong public. */
  pdf: string;
  /** Ảnh trang đầu để xem trước khi hover. */
  preview: string;
};

/** Chứng chỉ thật, xếp theo thứ tự trên LinkedIn. */
export const CERTIFICATIONS = [
  {
    title: 'IBM AI Developer',
    issuer: 'IBM',
    date: '2024-02-18',
    href: 'https://coursera.org/share/30975dfca0341f8ff6b764bd2c6666c6',
    pdf: asset('certificates/KP4AZP64BPC2.pdf'),
    preview: asset('certificates/previews/KP4AZP64BPC2.jpg'),
  },
  {
    title: 'Building AI Applications with Watson APIs',
    issuer: 'IBM',
    date: '2024-02-18',
    href: 'https://coursera.org/share/c002140e4cbc96f333e021c6b1878f05',
    pdf: asset('certificates/KWSGX629NDGL.pdf'),
    preview: asset('certificates/previews/KWSGX629NDGL.jpg'),
  },
  {
    title: 'Build & Deploy AI Applications with Python & Flask',
    issuer: 'IBM',
    date: '2024-02-18',
    href: 'https://coursera.org/share/70c8d9e4ff83721c0fd1cb1abd0c11d1',
    pdf: asset('certificates/42RBND9C2TRA.pdf'),
    preview: asset('certificates/previews/42RBND9C2TRA.jpg'),
  },
  {
    title: 'Python for Data Science & AI: Hands-On Development',
    issuer: 'IBM',
    date: '2024-02-17',
    href: 'https://coursera.org/share/17997921a5bcde98b65a72b75539092e',
    pdf: asset('certificates/8ES794E7A4SM.pdf'),
    preview: asset('certificates/previews/8ES794E7A4SM.jpg'),
  },
  {
    title: 'Prompt Engineering for Generative AI: Build Better AI Prompts',
    issuer: 'IBM',
    date: '2024-02-15',
    href: 'https://coursera.org/share/cd091d8b19c811e1bdf3f9dcc628d5bd',
    pdf: asset('certificates/5FMHPX8JVE3C.pdf'),
    preview: asset('certificates/previews/5FMHPX8JVE3C.jpg'),
  },
  {
    title: 'Building AI Powered Chatbots Without Programming',
    issuer: 'IBM',
    date: '2024-02-16',
    href: 'https://coursera.org/share/716075b9e82a5598e426479fd5b6cdb6',
    pdf: asset('certificates/S4H5W96TF4JN.pdf'),
    preview: asset('certificates/previews/S4H5W96TF4JN.jpg'),
  },
  {
    title: 'Generative AI Essentials: From Fundamentals to Real-World Applications',
    issuer: 'IBM',
    date: '2024-02-15',
    href: 'https://coursera.org/share/6155c05be776db76f967c4a8dbb64a80',
    pdf: asset('certificates/7GH9J3DNMREC.pdf'),
    preview: asset('certificates/previews/7GH9J3DNMREC.jpg'),
  },
  {
    title: 'Intermediate Web and Front-End Development',
    issuer: 'IBM',
    date: '2024-02-06',
    href: 'https://coursera.org/share/89f28d4b6c110fc7e78eba29dc782522',
    pdf: asset('certificates/XFUCY9QXQZ4X.pdf'),
    preview: asset('certificates/previews/XFUCY9QXQZ4X.jpg'),
  },
  {
    title: 'Designing User Interfaces and Experiences (UI/UX)',
    issuer: 'IBM',
    date: '2024-02-03',
    href: 'https://coursera.org/share/b37358bf8465de4dfd03384ba1aab915',
    pdf: asset('certificates/ASBQMCQ6NQ63.pdf'),
    preview: asset('certificates/previews/ASBQMCQ6NQ63.jpg'),
  },
  {
    title: 'Getting Started with Git and GitHub',
    issuer: 'IBM',
    date: '2024-02-05',
    href: 'https://coursera.org/share/f10473f80c915e2b17e369ebb3ea5193',
    pdf: asset('certificates/E939RYV9LC2K.pdf'),
    preview: asset('certificates/previews/E939RYV9LC2K.jpg'),
  },
  {
    title: 'Developing Front-End Apps with React',
    issuer: 'IBM',
    date: '2024-02-05',
    href: 'https://coursera.org/share/9d71f66793480cb4d0cb9a7f60e34f18',
    pdf: asset('certificates/S378SWVA92LC.pdf'),
    preview: asset('certificates/previews/S378SWVA92LC.jpg'),
  },
  {
    title: 'Developing Websites and Front-Ends with Bootstrap',
    issuer: 'IBM',
    date: '2024-02-03',
    href: 'https://coursera.org/share/d97b5ba062d7f30a9e00c65287827610',
    pdf: asset('certificates/YYH34PYULQ8B.pdf'),
    preview: asset('certificates/previews/YYH34PYULQ8B.jpg'),
  },
  {
    title: 'Introduction to Software Engineering',
    issuer: 'IBM',
    date: '2024-02-02',
    href: 'https://coursera.org/share/89aeb22260b34391dc083e955c60f8df',
    pdf: asset('certificates/XHNU9XW6F3PY.pdf'),
    preview: asset('certificates/previews/XHNU9XW6F3PY.jpg'),
  },
  {
    title: 'Getting Started with Front-End and Web Development',
    issuer: 'IBM',
    date: '2024-02-01',
    href: 'https://coursera.org/share/14b62ff749dcdf804262aaaaf7e322da',
    pdf: asset('certificates/PQZ45Q6DEHEE.pdf'),
    preview: asset('certificates/previews/PQZ45Q6DEHEE.jpg'),
  },
  {
    title: 'Introduction to HTML, CSS, & JavaScript',
    issuer: 'IBM',
    date: '2024-02-03',
    href: 'https://coursera.org/share/e00b30e57a80a77351b818ea037efbd8',
    pdf: asset('certificates/HJ78DW74J2BB.pdf'),
    preview: asset('certificates/previews/HJ78DW74J2BB.jpg'),
  },
  {
    title: 'AI Foundations: How Artificial Intelligence Works',
    issuer: 'IBM',
    date: '2024-02-15',
    href: 'https://coursera.org/share/821045e6fce93d1e5cd7d00f96ce1561',
    pdf: asset('certificates/AJUTP2C27LGC.pdf'),
    preview: asset('certificates/previews/AJUTP2C27LGC.jpg'),
  },
] as const satisfies readonly Certification[];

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
