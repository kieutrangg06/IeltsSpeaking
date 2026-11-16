"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuthStore } from "@/store/authStore";
import { historyApi } from "@/lib/api";
import { StatsResponse, Submission } from "@/types";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Mic,
  Award,
  TrendingUp,
  BarChart2,
  Clock,
  ArrowRight,
  ExternalLink,
  Loader2,
  Target,
} from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, subData] = await Promise.all([
          historyApi.getStats(),
          historyApi.getSubmissions({ limit: 4 }),
        ]);
        setStats(statsData);
        setRecentSubmissions(subData);
      } catch (err) {
        console.error("Failed to load dashboard statistics:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <AuthGuard>
      <div className="space-y-6 animate-fadeIn pb-12 font-sans">
        {/* Welcome Banner */}
        <div className="rounded-xl bg-white border border-gray-200 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs font-semibold mb-2.5">
              <Target className="w-3.5 h-3.5 text-[#a6192e]" />
              <span>Bảng Tổng hợp Kết quả Thí sinh</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Xin chào, {user?.full_name || "Thí sinh"}!
            </h1>
            <p className="text-sm text-gray-600 mt-1 max-w-xl">
              Mục tiêu hiện tại:{" "}
              <strong className="text-[#a6192e]">IELTS Band {user?.target_band?.toFixed(1) || "6.5"}</strong>. Hãy duy trì luyện tập đều đặn để cải thiện độ trôi chảy và độ chính xác ngữ pháp.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <Link
              href="/practice"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-sm shadow transition active:scale-95 uppercase tracking-wide"
            >
              <Mic className="w-4 h-4" />
              <span>Vào Phòng Luyện Thi</span>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        {loading ? (
          <div className="flex items-center justify-center py-12 text-gray-500 bg-white rounded-xl border border-gray-200">
            <Loader2 className="w-6 h-6 animate-spin text-[#a6192e] mr-2" />
            <span className="text-sm">Đang tải số liệu thống kê...</span>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Current Band */}
              <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Band gần nhất
                  </span>
                  <div className="p-1.5 rounded bg-[#fdf2f2] text-[#a6192e]">
                    <Award className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-gray-900 font-mono">
                  {stats?.current_band ? stats.current_band.toFixed(1) : "—"}
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Kết quả bài thi mới nhất</p>
              </div>

              {/* Average Band */}
              <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Band trung bình
                  </span>
                  <div className="p-1.5 rounded bg-blue-50 text-blue-600">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-gray-900 font-mono">
                  {stats?.average_band ? stats.average_band.toFixed(1) : "—"}
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Tính trên tất cả lượt thi</p>
              </div>

              {/* Best Band */}
              <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Band cao nhất
                  </span>
                  <div className="p-1.5 rounded bg-green-50 text-green-600">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-green-600 font-mono">
                  {stats?.best_band ? stats.best_band.toFixed(1) : "—"}
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Điểm số cao nhất đạt được</p>
              </div>

              {/* Total Practices */}
              <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Số bài đã làm
                  </span>
                  <div className="p-1.5 rounded bg-amber-50 text-amber-600">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-gray-900 font-mono">
                  {stats?.total_practices ?? 0}
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Tổng lượt ghi âm & chấm điểm</p>
              </div>
            </div>

            {/* Progress Chart */}
            <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-base font-bold text-gray-900 tracking-tight">Biểu đồ tiến bộ điểm số</h3>
                  <p className="text-xs text-gray-500">
                    Theo dõi điểm Tổng (Overall), Độ trôi chảy (FC), Từ vựng (LR) và Ngữ pháp (GRA)
                  </p>
                </div>
                <div className="flex items-center flex-wrap gap-3 text-xs text-gray-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#a6192e]" /> Overall
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Fluency
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Lexical
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-600" /> Grammar
                  </span>
                </div>
              </div>

              {stats && stats.progress_chart.length > 0 ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats.progress_chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                      <YAxis domain={[4.0, 9.0]} ticks={[4.0, 5.0, 6.0, 7.0, 8.0, 9.0]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#ffffff",
                          borderColor: "#e2e8f0",
                          borderRadius: "8px",
                          fontSize: "12px",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                          color: "#1e293b",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="overall_band"
                        name="Overall"
                        stroke="#a6192e"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "#a6192e" }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="fluency_score"
                        name="Fluency"
                        stroke="#2563eb"
                        strokeWidth={1.5}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="lexical_score"
                        name="Lexical"
                        stroke="#d97706"
                        strokeWidth={1.5}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="grammar_score"
                        name="Grammar"
                        stroke="#16a34a"
                        strokeWidth={1.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-60 flex flex-col items-center justify-center rounded-lg bg-gray-50 border border-dashed border-gray-200 text-gray-500 text-xs">
                  <BarChart2 className="w-7 h-7 mb-2 text-gray-400" />
                  <span>Chưa có dữ liệu bài thi. Hãy làm bài kiểm tra đầu tiên để tạo biểu đồ!</span>
                </div>
              )}
            </div>

            {/* Recent Practices Section */}
            <div className="rounded-xl bg-white border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-bold text-gray-900 tracking-tight">Bài thi gần đây</h3>
                  <p className="text-xs text-gray-500">Xem nhận xét, lỗi sai cần khắc phục và câu trả lời mẫu</p>
                </div>
                <Link
                  href="/history"
                  className="text-xs font-semibold text-[#a6192e] hover:text-[#871223] flex items-center gap-1"
                >
                  <span>Xem toàn bộ lịch sử</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentSubmissions.length > 0 ? (
                <div className="space-y-3">
                  {recentSubmissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-4 rounded-lg bg-gray-50 border border-gray-200 hover:border-gray-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#fdf2f2] text-[#a6192e] border border-[#fecaca]">
                            Part {sub.question?.topic?.part || 1}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(sub.created_at).toLocaleDateString()} lúc{" "}
                            {new Date(sub.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <h4 className="text-sm font-medium text-gray-900 line-clamp-1">
                          {sub.question?.question_text || "Câu hỏi luyện tập Speaking"}
                        </h4>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <span className="text-lg font-black font-mono text-[#a6192e]">
                            {sub.overall_band.toFixed(1)}
                          </span>
                          <span className="block text-[10px] text-gray-500 font-semibold uppercase">
                            Band
                          </span>
                        </div>

                        <Link
                          href={`/results/${sub.id}`}
                          className="px-3 py-1.5 rounded bg-white hover:bg-gray-100 text-xs font-semibold text-gray-700 border border-gray-300 transition flex items-center gap-1 shadow-sm"
                        >
                          <span>Xem kết quả</span>
                          <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500 text-xs bg-gray-50 rounded-lg border border-dashed border-gray-200">
                  Bạn chưa thực hiện bài thi Speaking nào. Hãy vào Phòng luyện thi để bắt đầu!
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
