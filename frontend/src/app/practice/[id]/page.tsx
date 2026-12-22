"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AuthGuard } from "@/components/AuthGuard";
import { questionApi, practiceApi } from "@/lib/api";
import { Question } from "@/types";
import { Timer } from "@/components/Timer";
import { AudioRecorder, AudioRecorderHandle } from "@/components/AudioRecorder";
import {
  ArrowLeft,
  Lightbulb,
  FileEdit,
  Send,
  Loader2,
  CheckCircle,
  AlertCircle,
  Play,
  RotateCcw,
} from "lucide-react";

export default function PracticeRoomPage() {
  const params = useParams();
  const router = useRouter();
  const questionId = Number(params.id);

  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedTranscript, setRecordedTranscript] = useState<string>("");

  // Part 2 phase state: "prep" (60s) vs "speaking" (120s)
  const [part2Phase, setPart2Phase] = useState<"prep" | "speaking">("prep");
  const [candidateNotes, setCandidateNotes] = useState("");

  // Timer run state
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerKey, setTimerKey] = useState(0);

  // Idea Assistant drawer
  const [showIdeaAssistant, setShowIdeaAssistant] = useState(false);

  // Multi-step submission animation
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStep, setSubmissionStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const recorderRef = useRef<AudioRecorderHandle>(null);

  useEffect(() => {
    const fetchQuestion = async () => {
      try {
        const data = await questionApi.getQuestion(questionId);
        setQuestion(data);
        if (data.topic?.part === 2) {
          setPart2Phase("prep");
          setIsTimerRunning(true);
        } else {
          // For Part 1 and 3, timer starts when user begins speaking
          setIsTimerRunning(false);
        }
      } catch (err) {
        console.error("Failed to load question:", err);
      } finally {
        setLoading(false);
      }
    };
    if (questionId) {
      fetchQuestion();
    }
  }, [questionId]);

  const part = question?.topic?.part || 1;

  // Determine timer duration
  let timerDuration = 45;
  let timerLabel = "Thời gian trả lời Part 1 (45 giây)";
  if (part === 2) {
    if (part2Phase === "prep") {
      timerDuration = 60;
      timerLabel = "Thời gian chuẩn bị ghi chú (60 giây)";
    } else {
      timerDuration = 120;
      timerLabel = "Thời gian nói liên tục (120 giây)";
    }
  } else if (part === 3) {
    timerDuration = 60;
    timerLabel = "Thời gian trả lời Part 3 (60 giây)";
  }

  // Handle Part 2 phase transition: from Prep (60s) -> Speaking (120s)
  const handleStartSpeakingPart2 = () => {
    setPart2Phase("speaking");
    setTimerKey((k) => k + 1);
    setIsTimerRunning(true);
    // Auto start recording in next tick
    setTimeout(() => {
      recorderRef.current?.start();
    }, 200);
  };

  // Timer finish handler
  const handleTimerFinish = () => {
    if (part === 2 && part2Phase === "prep") {
      // 60s prep finished -> automatically start speaking
      handleStartSpeakingPart2();
    } else {
      // Time is up for speaking -> automatically stop recording
      recorderRef.current?.stop();
      setIsTimerRunning(false);
    }
  };

  // Handle recorder state change from child component
  const handleRecordingStateChange = (recording: boolean) => {
    if (recording) {
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(false);
    }
  };

  // Submit audio and verified transcript
  const handleSubmitAudio = async () => {
    if (!recordedBlob || !question) return;

    setSubmitError(null);
    setIsSubmitting(true);
    setSubmissionStep(1);

    const t1 = setTimeout(() => setSubmissionStep(2), 1000);
    const t2 = setTimeout(() => setSubmissionStep(3), 2200);

    try {
      const formData = new FormData();
      formData.append("question_id", question.id.toString());
      formData.append(
        "audio_file",
        recordedBlob,
        `practice_${question.id}_${Date.now()}.webm`
      );
      if (recordedTranscript) {
        formData.append("client_transcript", recordedTranscript);
      }

      const submission = await practiceApi.submit(formData);
      clearTimeout(t1);
      clearTimeout(t2);
      setSubmissionStep(4);

      setTimeout(() => {
        router.push(`/results/${submission.id}`);
      }, 500);
    } catch (err: any) {
      clearTimeout(t1);
      clearTimeout(t2);
      console.error("Submission failed:", err);
      setSubmitError(
        err.response?.data?.detail || "Quá trình đánh giá bài nói gặp sự cố. Vui lòng thử lại."
      );
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthGuard>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin text-[#a6192e] mb-3" />
          <p className="text-sm font-medium">Đang vào phòng thi IELTS...</p>
        </div>
      </AuthGuard>
    );
  }

  if (!question) {
    return (
      <AuthGuard>
        <div className="p-8 text-center text-gray-500 bg-white rounded-xl border border-gray-200">
          <p>Không tìm thấy thông tin câu hỏi.</p>
          <Link href="/practice" className="mt-3 inline-block text-[#a6192e] underline text-xs font-semibold">
            Quay lại ngân hàng câu hỏi
          </Link>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn pb-12">
        {/* Navigation & Header */}
        <div className="flex items-center justify-between">
          <Link
            href="/practice"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#a6192e] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Rời phòng thi / Danh sách câu hỏi</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowIdeaAssistant(!showIdeaAssistant)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
              <span>{showIdeaAssistant ? "Ẩn gợi ý ý tưởng" : "💡 Gợi ý dàn ý (Idea)"}</span>
            </button>
          </div>
        </div>

        {/* Exam Stage Banner */}
        <div className="p-6 sm:p-7 rounded-xl bg-white border border-gray-200 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider bg-[#fdf2f2] text-[#a6192e] border border-[#fecaca]">
                IELTS Speaking Part {part}
              </span>
              {question.topic && (
                <span className="text-xs text-gray-600 font-medium">
                  Chủ đề: {question.topic.title}
                </span>
              )}
            </div>

            {part === 2 && (
              <span
                className={`px-2.5 py-1 rounded text-xs font-bold ${
                  part2Phase === "prep"
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-green-50 text-green-800 border border-green-200"
                }`}
              >
                {part2Phase === "prep" ? "Giai đoạn 1: Chuẩn bị 1 phút" : "Giai đoạn 2: Trả lời 2 phút"}
              </span>
            )}
          </div>

          {/* Question Text */}
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug whitespace-pre-line mb-3">
            {question.question_text}
          </h2>

          {/* Part 2 Cue card points */}
          {part === 2 && question.cue_card_points && (
            <div className="mt-3 p-4 rounded-lg bg-gray-50 border border-gray-200 text-xs sm:text-sm text-gray-800 space-y-1.5">
              <span className="font-semibold text-gray-900">You should say:</span>
              <ul className="list-disc pl-5 space-y-1 text-gray-600">
                {question.cue_card_points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Idea Assistant Drawer */}
          {showIdeaAssistant && question.sample_ideas && (
            <div className="mt-4 p-4 rounded-lg bg-amber-50/80 border border-amber-200 animate-fadeIn">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider mb-2">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>Gợi ý hướng trả lời & Từ vựng mở rộng</span>
              </div>
              <p className="text-xs sm:text-sm text-amber-950 leading-relaxed whitespace-pre-line">
                {question.sample_ideas}
              </p>
            </div>
          )}
        </div>

        {/* Part 2 Note-taking scratchpad during Preparation */}
        {part === 2 && part2Phase === "prep" && (
          <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm animate-fadeIn">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-800">
                <FileEdit className="w-4 h-4 text-[#a6192e]" />
                <span>Giấy nháp thí sinh (1 phút phác thảo dàn bài)</span>
              </div>
              <button
                onClick={handleStartSpeakingPart2}
                className="px-3.5 py-1.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold transition uppercase tracking-wide flex items-center gap-1.5 shadow-sm"
              >
                <span>Bắt đầu nói ngay (Bỏ qua chuẩn bị)</span>
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
            <textarea
              rows={4}
              value={candidateNotes}
              onChange={(e) => setCandidateNotes(e.target.value)}
              placeholder="Ghi nhanh từ khóa, ý tưởng và dàn bài cho bài nói Part 2..."
              className="w-full p-3.5 rounded-lg bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition resize-none font-mono"
            />
          </div>
        )}

        {/* Timer & MediaRecorder Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Timer Card */}
          <div className="md:col-span-4">
            <Timer
              key={`${timerKey}-${part2Phase}-${timerDuration}`}
              totalSeconds={timerDuration}
              isRunning={isTimerRunning}
              label={timerLabel}
              onFinish={handleTimerFinish}
            />
          </div>

          {/* Audio Recorder Card */}
          <div className="md:col-span-8 space-y-4">
            <AudioRecorder
              ref={recorderRef}
              onRecordingComplete={(blob, transcript) => {
                setRecordedBlob(blob);
                setRecordedTranscript(transcript);
              }}
              onRecordingStateChange={handleRecordingStateChange}
              isSubmitting={isSubmitting}
              disabled={part === 2 && part2Phase === "prep"}
              maxSeconds={timerDuration}
            />

            {/* Error Message if submit failed */}
            {submitError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#a6192e]" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Submit Speaking Button */}
            {recordedBlob && !isSubmitting && (
              <button
                onClick={handleSubmitAudio}
                className="w-full py-3.5 px-6 rounded-lg bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-sm shadow transition active:scale-95 flex items-center justify-center gap-2 uppercase tracking-wide"
              >
                <Send className="w-4 h-4" />
                <span>Nộp bài & Yêu cầu Chấm điểm IELTS</span>
              </button>
            )}
          </div>
        </div>

        {/* Submission Loading Overlay with Animated Steps */}
        {isSubmitting && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md p-6 sm:p-7 rounded-xl bg-white border border-gray-200 shadow-xl flex flex-col items-center text-center">
              <Loader2 className="w-10 h-10 text-[#a6192e] animate-spin mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-1">
                Đang xử lý & Đánh giá bài nói IELTS
              </h3>
              <p className="text-xs text-gray-500 mb-5">
                Vui lòng đợi trong giây lát trong khi hệ thống phân tích câu trả lời của bạn...
              </p>

              {/* Steps Progress */}
              <div className="w-full space-y-2.5 text-left text-xs">
                <div
                  className={`p-3 rounded-lg border flex items-center gap-3 transition ${
                    submissionStep >= 1
                      ? "bg-[#fdf2f2] border-[#fecaca] text-gray-800"
                      : "border-gray-200 text-gray-400"
                  }`}
                >
                  {submissionStep > 1 ? (
                    <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-[#a6192e] animate-spin shrink-0" />
                  )}
                  <span>1. Xác thực & chuẩn hóa transcript giọng nói...</span>
                </div>

                <div
                  className={`p-3 rounded-lg border flex items-center gap-3 transition ${
                    submissionStep >= 2
                      ? "bg-[#fdf2f2] border-[#fecaca] text-gray-800"
                      : "border-gray-200 text-gray-400"
                  }`}
                >
                  {submissionStep > 2 ? (
                    <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                  ) : submissionStep === 2 ? (
                    <Loader2 className="w-4 h-4 text-[#a6192e] animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-gray-300 inline-block shrink-0" />
                  )}
                  <span>2. Chấm điểm 4 tiêu chí & Phát hiện lỗi sai ngữ pháp...</span>
                </div>

                <div
                  className={`p-3 rounded-lg border flex items-center gap-3 transition ${
                    submissionStep >= 3
                      ? "bg-[#fdf2f2] border-[#fecaca] text-gray-800"
                      : "border-gray-200 text-gray-400"
                  }`}
                >
                  {submissionStep >= 4 ? (
                    <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                  ) : submissionStep === 3 ? (
                    <Loader2 className="w-4 h-4 text-[#a6192e] animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-gray-300 inline-block shrink-0" />
                  )}
                  <span>3. Đề xuất từ vựng nâng cao & Sinh bài mẫu Band 8.0+...</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
