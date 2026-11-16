"use client";

import React from "react";
import Link from "next/link";
import { Question } from "@/types";
import { Mic, ChevronRight, Bookmark } from "lucide-react";

interface QuestionCardProps {
  question: Question;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({ question }) => {
  const part = question.topic?.part || 1;

  const getPartBadge = (p: number) => {
    switch (p) {
      case 1:
        return { label: "Part 1 (Hỏi đáp ngắn)", bg: "bg-[#fdf2f2]", text: "text-[#a6192e]", border: "border-[#fecaca]" };
      case 2:
        return { label: "Part 2 (Cue Card)", bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200" };
      case 3:
        return { label: "Part 3 (Thảo luận sâu)", bg: "bg-blue-50", text: "text-blue-800", border: "border-blue-200" };
      default:
        return { label: `Part ${p}`, bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" };
    }
  };

  const badge = getPartBadge(part);

  return (
    <div className="rounded-xl bg-white border border-gray-200 p-5 hover:border-[#a6192e] hover:shadow-md transition flex flex-col justify-between font-sans">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
            {badge.label}
          </span>
          {question.topic && (
            <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
              <Bookmark className="w-3.5 h-3.5 text-gray-400" />
              {question.topic.title}
            </span>
          )}
        </div>

        <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-[#a6192e] transition line-clamp-3 leading-snug">
          {question.question_text}
        </h3>

        {question.cue_card_points && Array.isArray(question.cue_card_points) && (
          <ul className="mt-3 space-y-1 pl-4 list-disc text-xs text-gray-600">
            {question.cue_card_points.slice(0, 3).map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
            {question.cue_card_points.length > 3 && (
              <li className="text-gray-400 italic">+{question.cue_card_points.length - 3} gợi ý khác...</li>
            )}
          </ul>
        )}
      </div>

      <div className="mt-5 pt-3.5 border-t border-gray-100 flex items-center justify-between">
        <span className="text-[11px] text-gray-500 font-medium">
          {part === 1 ? "45s trả lời" : part === 2 ? "1p chuẩn bị + 2p nói" : "60s trả lời"}
        </span>

        <Link
          href={`/practice/${question.id}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold shadow-xs transition uppercase tracking-wide"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>Vào phòng thi</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
