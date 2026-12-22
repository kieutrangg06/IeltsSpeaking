"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/AuthGuard";
import { historyApi } from "@/lib/api";
import { Submission } from "@/types";
import {
  History as HistoryIcon,
  ExternalLink,
  Volume2,
  Calendar,
  Mic,
  Loader2,
  Pause,
} from "lucide-react";

export default function HistoryPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await historyApi.getSubmissions();
        setSubmissions(data);
      } catch (err) {
        console.error("Failed to load history:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const togglePlayAudio = (sub: Submission) => {
    if (!sub.audio_path) return;

    const fullUrl = sub.audio_path.startsWith("http")
      ? sub.audio_path
      : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}${sub.audio_path}`;

    if (playingAudioId === sub.id) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlayingAudioId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(fullUrl);
      audioRef.current = audio;
      audio.play().catch((e) => console.warn("Audio playback failed:", e));
      setPlayingAudioId(sub.id);
      audio.onended = () => setPlayingAudioId(null);
    }
  };

  return (
    <AuthGuard>
      <div className="space-y-6 animate-fadeIn pb-12 font-sans">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs font-semibold mb-2">
              <HistoryIcon className="w-3.5 h-3.5 text-[#a6192e]" />
              <span>Hồ sơ lưu trữ bài thi</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Lịch Sử Luyện Thi Speaking
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Xem lại các bài thi trước đây, nghe lại file ghi âm và kiểm tra chi tiết lỗi sai từng lần nói.
            </p>
          </div>

          <Link
            href="/practice"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-xs shadow-sm transition uppercase tracking-wide"
          >
            <Mic className="w-4 h-4" />
            <span>Luyện tập câu mới</span>
          </Link>
        </div>

        {/* History Table */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500 bg-white rounded-xl border border-gray-200">
            <Loader2 className="w-8 h-8 animate-spin text-[#a6192e] mb-2" />
            <span className="text-xs">Đang tải lịch sử bài thi...</span>
          </div>
        ) : submissions.length > 0 ? (
          <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-600 uppercase tracking-wider font-semibold bg-gray-50">
                    <th className="py-3.5 px-5">Thời gian</th>
                    <th className="py-3.5 px-5">Câu hỏi & Chủ đề</th>
                    <th className="py-3.5 px-3 text-center">Part</th>
                    <th className="py-3.5 px-3 text-center">Overall</th>
                    <th className="py-3.5 px-3 text-center hidden md:table-cell">Fluency</th>
                    <th className="py-3.5 px-3 text-center hidden md:table-cell">Lexical</th>
                    <th className="py-3.5 px-3 text-center hidden md:table-cell">Grammar</th>
                    <th className="py-3.5 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-800">
                  {submissions.map((sub) => {
                    const part = sub.question?.topic?.part || 1;
                    const isAudioPlaying = playingAudioId === sub.id;

                    return (
                      <tr key={sub.id} className="hover:bg-gray-50/80 transition">
                        <td className="py-3.5 px-5 text-gray-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span>{new Date(sub.created_at).toLocaleDateString()}</span>
                          </div>
                          <span className="text-[10px] text-gray-400 block ml-5">
                            {new Date(sub.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </td>

                        <td className="py-3.5 px-5 max-w-xs sm:max-w-md">
                          <div className="font-medium text-gray-900 line-clamp-1">
                            {sub.question?.question_text || "Câu hỏi IELTS Speaking"}
                          </div>
                          {sub.question?.topic && (
                            <span className="text-[11px] text-gray-500">
                              Chủ đề: {sub.question.topic.title}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#fdf2f2] text-[#a6192e] border border-[#fecaca]">
                            P{part}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-center font-mono font-bold text-sm text-[#a6192e]">
                          {sub.overall_band.toFixed(1)}
                        </td>

                        <td className="py-3.5 px-3 text-center font-mono text-gray-600 hidden md:table-cell">
                          {sub.fluency_score.toFixed(1)}
                        </td>

                        <td className="py-3.5 px-3 text-center font-mono text-gray-600 hidden md:table-cell">
                          {sub.lexical_score.toFixed(1)}
                        </td>

                        <td className="py-3.5 px-3 text-center font-mono text-gray-600 hidden md:table-cell">
                          {sub.grammar_score.toFixed(1)}
                        </td>

                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            {sub.audio_path && (
                              <button
                                onClick={() => togglePlayAudio(sub)}
                                title="Nghe lại file ghi âm"
                                className={`p-2 rounded border transition ${
                                  isAudioPlaying
                                    ? "bg-[#fdf2f2] text-[#a6192e] border-[#fecaca]"
                                    : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200"
                                }`}
                              >
                                {isAudioPlaying ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Volume2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}

                            <Link
                              href={`/results/${sub.id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-white hover:bg-gray-50 text-gray-700 hover:text-[#a6192e] font-medium transition border border-gray-300 shadow-xs"
                            >
                              <span>Xem kết quả</span>
                              <ExternalLink className="w-3 h-3 text-gray-400" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-12 text-center rounded-xl bg-white border border-dashed border-gray-300 text-gray-500">
            <HistoryIcon className="w-8 h-8 mx-auto mb-3 text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-800">Chưa có bài thi nào được ghi lại</h3>
            <p className="text-xs text-gray-500 mt-1">Hãy vào Phòng luyện thi để bắt đầu buổi thi đầu tiên.</p>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
