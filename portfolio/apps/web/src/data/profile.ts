export interface Experience {
  company: string;
  role: string;
  period: string;
  description: string;
}

export interface Project {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  body: string;
}

/**
 * Public profile content. Deliberately has no email or phone fields:
 * contact and booking go through Cal.com (see /book).
 */
export interface Profile {
  name: string;
  role: string;
  bio: string;
  location: string;
  timezone: string;
  education: string;
  quote: string;
  experiences: Experience[];
  projects: Project[];
}

export const profile: Profile = {
  name: "Phạm Hồng Thái",
  role: "Web Development Specialist",
  bio: "5 năm kinh nghiệm phát triển và tối ưu website — từ front-end responsive, SEO và hiệu suất đến vận hành hosting, bảo mật và phân tích dữ liệu. Gần đây tôi tập trung vào ứng dụng AI/LLM vào quy trình nội dung và nền tảng trí tuệ doanh nghiệp, với mục tiêu biến kỹ thuật thành trải nghiệm người dùng và giá trị kinh doanh rõ ràng.",
  location: "Quận 7, TP. Hồ Chí Minh",
  timezone: "Asia/Ho_Chi_Minh",
  education: "CĐ Viễn Đông — Tin Học Ứng Dụng (09/2019 - 04/2022)",
  quote:
    "Với tôi, mỗi khởi đầu mới luôn là một hành trình tràn đầy năng lượng và nhiệt huyết — nơi kinh nghiệm đã được tích lũy sẽ trở thành bệ phóng cho những ý tưởng sáng tạo, sự bứt phá và những giá trị bền vững.",
  experiences: [
    {
      company: "D2DHOME",
      role: "Web Developer",
      period: "09/2023 - 09/2026",
      description:
        "Quản lý & vận hành 2 website (thương mại điện tử + website dịch vụ), giám sát hosting/server, duy trì uptime mục tiêu 99.9%. Thiết lập backup ngày/tuần, cấu hình SSL, cập nhật bản vá và phòng chống mã độc. Technical SEO & performance: tối ưu tốc độ tải, Core Web Vitals, cấu trúc site và SEO On-page; cải thiện UI/UX. Quản lý nội dung, hình ảnh, thông tin sản phẩm/dịch vụ; phối hợp khuyến mãi và các giai đoạn cao điểm bán hàng. Ứng dụng AI (ChatGPT, Claude, Gemini) vào nghiên cứu từ khóa, meta description, mô tả sản phẩm và tối ưu nội dung; tổng hợp KPI phục vụ phân tích/BI.",
    },
    {
      company: "Singita",
      role: "Remote Front-end Developer",
      period: "13/04/2023 - 01/05/2024",
      description:
        "Phân tích yêu cầu khách hàng, dựng wireframe và thiết kế UI/UX trên Figma. Xây website responsive với HTML5, CSS3, SASS, JavaScript thuần; tương thích đa trình duyệt/thiết bị. Tối ưu hiệu suất & SEO On-page, đạt Google PageSpeed trên 90. Triển khai, bàn giao hệ thống quản trị kèm tài liệu hướng dẫn; quản lý tiến độ và trao đổi trực tiếp với khách hàng từ xa.",
    },
    {
      company: "BFI",
      role: "Web Developer",
      period: "03/2022 - 06/2023",
      description:
        "Quản trị website, cập nhật nội dung/hình ảnh/giao diện, giữ nhất quán thương hiệu. Triển khai SEO On-page, cải thiện cấu trúc và khả năng hiển thị trên công cụ tìm kiếm. Quản lý hosting, sao lưu định kỳ, giám sát và xử lý sự cố kỹ thuật. Tối ưu bố cục & hành trình người dùng (UI/UX); phối hợp triển khai chiến dịch Marketing.",
    },
  ],
  projects: [
    {
      slug: "llm-hinh-anh",
      title: "LLM Hình ảnh",
      description:
        "Huấn luyện mô hình ngôn ngữ lớn phụ trách công việc liên quan đến hình ảnh của D2DHOME, đặt nền móng xây dựng trí tuệ doanh nghiệp (BI).",
      tags: ["AI", "LLM", "BI", "Leadership"],
      body: "Từ nhu cầu xử lý khối lượng lớn nội dung hình ảnh của công ty, tôi dẫn dắt nhóm huấn luyện LLM đảm nhiệm các tác vụ liên quan đến hình ảnh, tạo tiền đề cho hệ thống trí tuệ doanh nghiệp nội bộ. Trọng tâm là chuẩn hóa dữ liệu, đánh giá đầu ra và tích hợp vào quy trình hiện có.",
    },
    {
      slug: "d2dhome-web-platforms",
      title: "D2DHOME E-commerce & Service Platforms",
      description:
        "Vận hành đồng thời website thương mại điện tử và website dịch vụ, giữ uptime 99.9% trong các giai đoạn cao điểm.",
      tags: ["E-commerce", "Operations", "SEO"],
      body: "Quản trị hosting/server, backup, SSL, bản vá bảo mật; cập nhật sản phẩm/dịch vụ, triển khai chương trình khuyến mãi và theo dõi KPI.",
    },
    {
      slug: "ai-content-workflow",
      title: "AI-assisted Content Workflow",
      description:
        "Quy trình sản xuất nội dung chuẩn SEO có sự hỗ trợ của AI và kiểm duyệt thủ công.",
      tags: ["AI", "Content", "SEO"],
      body: "Dùng ChatGPT/Claude/Gemini cho research từ khóa, meta description, dàn ý, mô tả sản phẩm; kết hợp biên tập thủ công để đảm bảo chính xác và nhất quán thương hiệu.",
    },
    {
      slug: "frontend-performance-seo",
      title: "Front-end Performance & SEO (Singita)",
      description:
        "Website responsive đạt PageSpeed trên 90, kèm SEO On-page và bàn giao tài liệu cho khách hàng.",
      tags: ["Front-end", "Core Web Vitals", "SEO"],
      body: "Phân tích yêu cầu → wireframe Figma → HTML5/CSS3/SASS/JS thuần → tối ưu tốc độ → deploy và bàn giao hệ thống quản trị.",
    },
  ],
};
