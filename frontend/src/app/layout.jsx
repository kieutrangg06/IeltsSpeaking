// Khung HTML gốc của toàn bộ website (nạp font Open Sans và CSS toàn cục)
import "./globals.css";
// Metadata SEO hiển thị trên tiêu đề tab trình duyệt
export const metadata = {
    title: "IELTS Speaking Practice Portal | Hệ thống Luyện thi IELTS Speaking",
    description: "Phần mềm hỗ trợ luyện tập IELTS Speaking theo chuẩn đề thi Part 1, Part 2, Part 3. Thu âm và chấm điểm tự động theo thang điểm chuẩn IELTS.",
};
export default function RootLayout({ children, }) {
    return (<html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
        <link href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&display=swap" rel="stylesheet"/>
      </head>
      <body className="min-h-screen bg-slate-50 font-sans antialiased text-gray-900">
        {children}
      </body>
    </html>);
}
