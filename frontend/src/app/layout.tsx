import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IELTS Speaking Practice Portal | Hệ thống Luyện thi IELTS Speaking",
  description:
    "Phần mềm hỗ trợ luyện tập IELTS Speaking theo chuẩn đề thi Part 1, Part 2, Part 3. Thu âm và chấm điểm tự động theo thang điểm chuẩn IELTS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-slate-50 font-sans antialiased text-gray-900">
        {children}
      </body>
    </html>
  );
}
