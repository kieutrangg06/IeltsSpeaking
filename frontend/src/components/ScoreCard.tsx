"use client";

import React from "react";
import { Award, Zap, BookOpen, CheckSquare } from "lucide-react";
import { getBandBadge } from "@/lib/utils";

interface ScoreCardProps {
  overallBand: number;
  fluencyScore: number;
  lexicalScore: number;
  grammarScore: number;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({
  overallBand,
  fluencyScore,
  lexicalScore,
  grammarScore,
}) => {
  const badge = getBandBadge(overallBand);

  const criteria = [
    {
      name: "Fluency & Coherence",
      viName: "Độ trôi chảy & Mạch lạc",
      code: "FC",
      score: fluencyScore,
      icon: Zap,
      description: "Tốc độ nói, độ liền mạch và cách liên kết câu từ",
    },
    {
      name: "Lexical Resource",
      viName: "Vốn từ vựng",
      code: "LR",
      score: lexicalScore,
      icon: BookOpen,
      description: "Độ phong phú, chính xác và sử dụng cụm từ collocations",
    },
    {
      name: "Grammatical Accuracy",
      viName: "Độ chính xác Ngữ pháp",
      code: "GRA",
      score: grammarScore,
      icon: CheckSquare,
      description: "Đa dạng cấu trúc câu, độ chính xác thì và trật tự từ",
    },
  ];

  return (
    <div className="rounded-2xl bg-white border border-gray-200 p-6 sm:p-8 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Overall Band - Left */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-xl bg-gray-50 border border-gray-200 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-xs font-bold text-red-700 mb-4 border border-red-200">
            <Award className="w-4 h-4 text-red-600" />
            <span>Thang Điểm Chuẩn IELTS</span>
          </div>

          <div className="relative my-2">
            <div className="w-32 h-32 rounded-full border-4 border-red-600 bg-white flex flex-col items-center justify-center shadow-inner">
              <span className="text-4xl font-black text-red-600 font-mono tracking-tight">
                {overallBand.toFixed(1)}
              </span>
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mt-0.5">
                Band Score
              </span>
            </div>
          </div>

          <div
            className={`mt-4 px-3.5 py-1.5 rounded-full text-xs font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
          >
            {badge.label}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Đánh giá tổng hợp dựa trên 3 tiêu chí cốt lõi
          </p>
        </div>

        {/* Criteria Breakdown - Right */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700 mb-2">
            Chi tiết điểm theo từng tiêu chí
          </h3>

          {criteria.map((item) => {
            const Icon = item.icon;
            const percentage = (item.score / 9.0) * 100;
            return (
              <div
                key={item.code}
                className="p-4 rounded-xl bg-white border border-gray-200 hover:border-red-300 transition shadow-xs"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-red-50 text-red-600 border border-red-100">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-800">
                        {item.name} <span className="text-xs font-normal text-gray-500">({item.viName})</span>
                      </h4>
                      <p className="text-[11px] text-gray-500">{item.description}</p>
                    </div>
                  </div>
                  <span className="text-xl font-black text-red-600 font-mono ml-4">
                    {item.score.toFixed(1)}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden border border-gray-200">
                  <div
                    className="h-full rounded-full bg-red-600 transition-all duration-700"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
