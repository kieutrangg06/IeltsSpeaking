// Trang Kết quả chấm điểm (/results/[id]) — lấy chi tiết bài nộp và hiển thị FeedbackView
"use client";
import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AuthGuard } from "@/components/AppLayout";
import { historyApi } from "@/lib/api";
import { FeedbackView } from "@/components/FeedbackView";
import { ArrowLeft, Mic, Loader2, RotateCcw } from "lucide-react";
export default function ResultsPage() {
    const params = useParams();
    const submissionId = params.id;
    const [submission, setSubmission] = useState(null);
    const [loading, setLoading] = useState(true);
    // Tự động chạy khi component vừa mở hoặc khi biến phụ thuộc thay đổi
    useEffect(() => {
        // Hàm xử lý sự kiện / nghiệp vụ: fetchSubmission
        const fetchSubmission = async () => {
            try {
                const data = await historyApi.getSubmission(submissionId);
                setSubmission(data);
            }
            catch (err) {
                console.error("Failed to load submission:", err);
            }
            finally {
                setLoading(false);
            }
        };
        if (submissionId) {
            fetchSubmission();
        }
    }, [submissionId]);
    if (loading) {
        return (<AuthGuard>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin text-[#a6192e] mb-3"/>
          <p className="text-sm font-medium">Đang tải báo cáo đánh giá kết quả...</p>
        </div>
      </AuthGuard>);
    }
    if (!submission) {
        return (<AuthGuard>
        <div className="p-8 text-center text-gray-500 bg-white rounded-xl border border-gray-200">
          <p>Không tìm thấy báo cáo đánh giá.</p>
          <Link href="/history" className="mt-3 inline-block text-[#a6192e] underline text-xs font-semibold">
            Quay lại lịch sử thi thử
          </Link>
        </div>
      </AuthGuard>);
    }
    const part = submission.question?.topic?.part || 1;
    return (<AuthGuard>
      <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn pb-12 font-sans">
        {/* Navigation Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link href="/history" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#a6192e] transition">
            <ArrowLeft className="w-4 h-4"/>
            <span>Quay lại Lịch sử Luyện thi</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link href={`/practice/${submission.question_id}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs border border-gray-300 shadow-xs transition">
              <RotateCcw className="w-3.5 h-3.5"/>
              <span>Làm lại câu này</span>
            </Link>

            <Link href="/practice" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold shadow-sm transition uppercase tracking-wide">
              <Mic className="w-3.5 h-3.5"/>
              <span>Luyện câu hỏi tiếp theo</span>
            </Link>
          </div>
        </div>

        {/* Question Header Card */}
        <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-[#fdf2f2] text-[#a6192e] border border-[#fecaca]">
              Part {part}
            </span>
            {submission.question?.topic && (<span className="text-xs text-gray-600 font-medium">
                Chủ đề: {submission.question.topic.title}
              </span>)}
            <span className="text-xs text-gray-500 ml-auto">
              Hoàn thành ngày {new Date(submission.created_at).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-lg sm:text-xl font-bold text-gray-900 leading-snug">
            {submission.question?.question_text || "Câu hỏi IELTS Speaking"}
          </h1>
        </div>

        {/* Detailed Feedback & Scoring View */}
        <FeedbackView submission={submission}/>
      </div>
    </AuthGuard>);
}
