"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { Header } from "@/components/Header";
import {
  Mic,
  BarChart3,
  CheckCircle2,
  BookOpen,
  TrendingUp,
  ArrowRight,
  FileCheck,
  Award,
} from "lucide-react";

export default function LandingPage() {
  const { isAuthenticated, initAuth } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const features = [
    {
      icon: Mic,
      title: "Ghi âm & Chuyển giọng nói",
      description:
        "Tích hợp Web Audio API và mô hình Whisper/Gemini giúp chuyển đổi giọng nói tiếng Anh thành văn bản chính xác kèm dấu câu rõ ràng.",
    },
    {
      icon: BarChart3,
      title: "Chấm điểm chuẩn IELTS",
      description:
        "Chấm điểm theo thang 0 - 9.0 (bước nhảy 0.5) dựa trên 4 tiêu chí: Độ trôi chảy (FC), Vốn từ vựng (LR), Ngữ pháp (GRA) và Phát âm.",
    },
    {
      icon: CheckCircle2,
      title: "Phân tích & Sửa lỗi chi tiết",
      description:
        "Chỉ rõ từng vị trí sai ngữ pháp, câu từ lủng củng và cung cấp câu sửa đúng kèm giải thích chi tiết bằng tiếng Việt.",
    },
    {
      icon: BookOpen,
      title: "Nâng cấp từ vựng Band cao",
      description:
        "Gợi ý các từ vựng học thuật, collocation tự nhiên và thành ngữ phù hợp theo ngữ cảnh bài nói để nâng band điểm.",
    },
    {
      icon: Award,
      title: "Bài mẫu Band 8.0+ tham khảo",
      description:
        "Tạo bài nói mẫu đạt chuẩn Band 8.0+ dựa trên chính ý tưởng và luận điểm mà bạn vừa trình bày.",
    },
    {
      icon: TrendingUp,
      title: "Biểu đồ theo dõi tiến bộ",
      description:
        "Lưu trữ toàn bộ lịch sử thi thử và biểu diễn sự tiến bộ qua từng buổi luyện tập bằng biểu đồ trực quan.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-gray-900 flex flex-col selection:bg-[#a6192e] selection:text-white font-sans">
      <Header />

      {/* Hero Section */}
      <section className="pt-12 pb-16 md:pt-16 md:pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col items-center text-center">
        {/* Academic Student Project Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs font-semibold mb-6">
          <FileCheck className="w-4 h-4 text-[#a6192e]" />
          <span>Hệ thống Mô phỏng Phòng thi IELTS Speaking Trực tuyến</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight max-w-4xl leading-tight">
          Luyện thi IELTS Speaking chuẩn{" "}
          <span className="text-[#a6192e]">IDP & British Council</span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-gray-600 max-w-2xl leading-relaxed">
          Ghi âm câu trả lời thực tế cho Part 1, Part 2 và Part 3. Hệ thống tự động chuyển giọng nói thành văn bản, đánh giá điểm số và chỉ ra lỗi ngữ pháp kèm gợi ý sửa bài chi tiết.
        </p>

        {/* Action CTAs */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <Link
            href={isAuthenticated ? "/practice" : "/register"}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-sm shadow transition active:scale-95 uppercase tracking-wide"
          >
            <span>Bắt đầu Luyện thi ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded bg-white hover:bg-gray-50 text-gray-800 font-semibold text-sm border border-gray-300 shadow-sm transition"
            >
              <span>Vào Bảng điều khiển</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded bg-white hover:bg-gray-50 text-gray-800 font-semibold text-sm border border-gray-300 shadow-sm transition"
            >
              <span>Đăng nhập thử nghiệm</span>
            </Link>
          )}
        </div>

        {/* Demo Account Box */}
        <div className="mt-8 p-3.5 rounded bg-white border border-gray-200 text-xs text-gray-600 max-w-md shadow-sm">
          <span className="font-semibold text-gray-800">Tài khoản trải nghiệm mẫu: </span>
          <span className="font-mono text-[#a6192e] bg-[#fdf2f2] px-1.5 py-0.5 rounded border border-[#fecaca]">demo@example.com</span> /{" "}
          <span className="font-mono text-[#a6192e] bg-[#fdf2f2] px-1.5 py-0.5 rounded border border-[#fecaca]">Demo123456!</span>
        </div>
      </section>

      {/* 3 Exam Parts Overview */}
      <section className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-lg bg-white border border-gray-200 shadow-sm hover:border-[#a6192e] transition">
            <span className="inline-block px-2.5 py-1 rounded text-xs font-bold bg-[#fdf2f2] text-[#a6192e] border border-[#fecaca]">
              Part 1: Giao tiếp thường ngày
            </span>
            <h4 className="text-base font-bold text-gray-900 mt-3 mb-1.5">Phỏng vấn & Hỏi đáp</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              Thời gian trả lời chuẩn 45 giây mỗi câu hỏi xoay quanh chủ đề quen thuộc: Quê hương, Công việc, Sở thích, Thói quen sinh hoạt.
            </p>
          </div>

          <div className="p-5 rounded-lg bg-white border border-gray-200 shadow-sm hover:border-[#a6192e] transition">
            <span className="inline-block px-2.5 py-1 rounded text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              Part 2: Thuyết trình theo chủ đề
            </span>
            <h4 className="text-base font-bold text-gray-900 mt-3 mb-1.5">Cue Card độc thoại</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              Được cấp 1 phút chuẩn bị với bảng nháp số hóa, sau đó trình bày liên tục 2 phút về một trải nghiệm, người hay sự kiện cụ thể.
            </p>
          </div>

          <div className="p-5 rounded-lg bg-white border border-gray-200 shadow-sm hover:border-[#a6192e] transition">
            <span className="inline-block px-2.5 py-1 rounded text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
              Part 3: Thảo luận chuyên sâu
            </span>
            <h4 className="text-base font-bold text-gray-900 mt-3 mb-1.5">Tranh luận mở rộng</h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              Các câu hỏi mang tính xã hội, trừu tượng đòi hỏi khả năng tư duy phản biện, phân tích nguyên nhân - kết quả và dự đoán tương lai.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[#a6192e]">
            Chức năng hệ thống
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">
            Đầy đủ công cụ hỗ trợ luyện thi Speaking hiệu quả
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-lg bg-white border border-gray-200 shadow-sm hover:border-[#a6192e] transition flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded bg-[#fdf2f2] border border-[#fecaca] flex items-center justify-center text-[#a6192e] mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900 mb-1.5">{feature.title}</h3>
                  <p className="text-xs text-gray-600 leading-relaxed">{feature.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Official IELTS Style Footer matching ielts.org */}
      <footer className="mt-auto bg-[#a6192e] text-white py-10 px-4 sm:px-8 border-t border-[#871223]">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-white/20">
            <div>
              <span className="font-black text-3xl tracking-tight text-white uppercase">
                IELTS<span className="text-sm font-normal align-super ml-0.5 opacity-80">™</span>
              </span>
              <p className="text-xs text-white/80 mt-1 max-w-sm">
                Hệ thống mô phỏng thi nói trực tuyến theo format IELTS quốc tế.
              </p>
            </div>

            {/* Official 3 IELTS Partners branding matching ielts.org */}
            <div className="flex flex-wrap items-center gap-6 sm:gap-8 text-xs font-bold tracking-wider uppercase text-white/90">
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-white" />
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-white mr-1" />
                <span>BRITISH COUNCIL</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-black text-sm lowercase">idp</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-extrabold">CAMBRIDGE</span>
                <span className="text-[10px] font-medium lowercase">English</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/70">
            <div className="flex flex-wrap gap-4 sm:gap-6 font-medium">
              <span className="hover:text-white cursor-pointer transition">About us</span>
              <span className="hover:text-white cursor-pointer transition">Accessibility</span>
              <span className="hover:text-white cursor-pointer transition">Complaints</span>
              <span className="hover:text-white cursor-pointer transition">Legal & policies</span>
              <span className="hover:text-white cursor-pointer transition">Sitemap</span>
            </div>
            <p>© 2026. IELTS Speaking Simulation. Hệ thống thi thử IELTS Speaking.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
