// Component hiển thị toàn bộ kết quả sau khi chấm: ScoreCard, trình phát audio, Transcript, bảng sửa lỗi ngữ pháp, từ vựng & bài mẫu
"use client";
import React, { useState } from "react";
import { FileText, AlertTriangle, Award, Copy, Check, Volume2, BookOpen, Zap, CheckSquare } from "lucide-react";

// Phân loại nhãn trình độ và màu sắc theo thang điểm Band IELTS
function getBandBadge(band) {
    if (band >= 8.0) return { label: "Very Good User (Band 8.0+)", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-300" };
    if (band >= 7.0) return { label: "Good User (Band 7.0 - 7.5)", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-300" };
    if (band >= 6.0) return { label: "Competent User (Band 6.0 - 6.5)", bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-300" };
    return { label: "Modest User (Dưới 6.0)", bg: "bg-red-50", text: "text-red-700", border: "border-red-300" };
}

// Khối hiển thị vòng tròn điểm Overall Band và 3 tiêu chí (gộp vào FeedbackView để giảm số file)
function ScoreCard({ overallBand, fluencyScore, lexicalScore, grammarScore }) {
    const badge = getBandBadge(overallBand);
    const criteria = [
        { name: "Fluency & Coherence", viName: "Độ trôi chảy & Mạch lạc", code: "FC", score: fluencyScore, icon: Zap, description: "Tốc độ nói, độ liền mạch và cách liên kết câu từ" },
        { name: "Lexical Resource", viName: "Vốn từ vựng", code: "LR", score: lexicalScore, icon: BookOpen, description: "Độ phong phú, chính xác và sử dụng cụm từ collocations" },
        { name: "Grammatical Accuracy", viName: "Độ chính xác Ngữ pháp", code: "GRA", score: grammarScore, icon: CheckSquare, description: "Đa dạng cấu trúc câu, độ chính xác thì và trật tự từ" },
    ];
    return (<div className="rounded-2xl bg-white border border-gray-200 p-6 sm:p-8 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-xl bg-gray-50 border border-gray-200 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-xs font-bold text-red-700 mb-4 border border-red-200">
            <Award className="w-4 h-4 text-red-600"/><span>Thang Điểm Chuẩn IELTS</span>
          </div>
          <div className="w-32 h-32 rounded-full border-4 border-red-600 bg-white flex flex-col items-center justify-center shadow-inner my-2">
            <span className="text-4xl font-black text-red-600 font-mono">{overallBand.toFixed(1)}</span>
            <span className="text-[11px] font-bold text-gray-500 uppercase mt-0.5">Band Score</span>
          </div>
          <div className={`mt-4 px-3.5 py-1.5 rounded-full text-xs font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>{badge.label}</div>
        </div>
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700">Chi tiết điểm theo từng tiêu chí</h3>
          {criteria.map((item) => {
            const Icon = item.icon;
            return (<div key={item.code} className="p-4 rounded-xl bg-white border border-gray-200 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-red-50 text-red-600 border border-red-100"><Icon className="w-4 h-4"/></div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-800">{item.name} <span className="text-xs font-normal text-gray-500">({item.viName})</span></h4>
                      <p className="text-[11px] text-gray-500">{item.description}</p>
                    </div>
                  </div>
                  <span className="text-xl font-black text-red-600 font-mono ml-4">{item.score.toFixed(1)}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden border border-gray-200">
                  <div className="h-full rounded-full bg-red-600 transition-all duration-700" style={{ width: `${(item.score / 9.0) * 100}%` }}/>
                </div>
              </div>);
          })}
        </div>
      </div>
    </div>);
}
export const FeedbackView = ({ submission }) => {
    const [copied, setCopied] = useState(false);
    const feedback = submission.feedback_json;
    // Sao chép bài trả lời mẫu Band 8.0+ vào clipboard
    const handleCopyModelAnswer = () => {
        if (submission.model_answer) {
            navigator.clipboard.writeText(submission.model_answer);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };
    // Ghép URL đầy đủ để phát lại file ghi âm từ thư mục /uploads của Backend
    const audioSrc = submission.audio_path
        ? submission.audio_path.startsWith("http")
            ? submission.audio_path
            : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}${submission.audio_path}`
        : null;
    return (<div className="space-y-6 animate-fadeIn">
      {/* 1. Score Summary Card */}
      <ScoreCard overallBand={submission.overall_band} fluencyScore={submission.fluency_score} lexicalScore={submission.lexical_score} grammarScore={submission.grammar_score}/>

      {/* 2. Audio Playback if available */}
      {audioSrc && (<div className="p-4 rounded-xl bg-white border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-lg bg-red-50 text-red-600 border border-red-100">
              <Volume2 className="w-5 h-5"/>
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-800">Bản ghi âm bài nói của bạn</h4>
              <p className="text-xs text-gray-500">Nghe lại để tự đánh giá phát âm và ngữ điệu</p>
            </div>
          </div>
          <audio controls src={audioSrc} className="w-full sm:w-80 h-10 rounded-lg outline-none"/>
        </div>)}

      {/* 3. Your Transcript */}
      <div className="rounded-xl bg-white border border-gray-200 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="p-2 rounded-lg bg-red-50 text-red-600">
            <FileText className="w-4 h-4"/>
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Văn bản nhận diện giọng nói (Transcript)</h3>
            <span className="text-xs text-gray-500">
              Văn bản được bóc tách trực tiếp từ file ghi âm của bạn
            </span>
          </div>
        </div>
        <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 text-sm leading-relaxed text-gray-800 font-sans italic">
          &ldquo;{submission.transcript}&rdquo;
        </div>
      </div>

      {/* 4. Grammar & Accuracy Corrections */}
      <div className="rounded-xl bg-white border border-gray-200 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-lg bg-red-50 text-red-600 border border-red-100">
            <AlertTriangle className="w-4 h-4"/>
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Chi tiết chẩn đoán lỗi ngữ pháp</h3>
            <p className="text-xs text-gray-500">Chỉ ra các câu/từ dùng chưa chuẩn kèm giải thích bằng Tiếng Việt</p>
          </div>
        </div>

        {feedback.grammar_corrections && feedback.grammar_corrections.length > 0 ? (<div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-700 bg-gray-50 uppercase tracking-wider font-bold">
                  <th className="py-3 px-4 w-1/3">Câu / Cụm từ bạn nói</th>
                  <th className="py-3 px-4 w-1/3">Câu sửa chuẩn</th>
                  <th className="py-3 px-4 w-1/3">Giải thích (Tiếng Việt)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-gray-800">
                {feedback.grammar_corrections.map((item, idx) => (<tr key={idx} className="hover:bg-gray-50/80 transition">
                    <td className="py-3.5 px-4 font-mono text-red-600 bg-red-50/50 line-through">
                      {item.original}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold bg-emerald-50/50">
                      {item.corrected}
                    </td>
                    <td className="py-3.5 px-4 text-gray-700 leading-relaxed">
                      {item.explanation}
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>) : (<div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            ✓ Ngữ pháp rất chuẩn xác! Không phát hiện lỗi ngữ pháp đáng kể trong bài nói này.
          </div>)}
      </div>

      {/* 5. Vocabulary & Collocation Upgrades */}
      <div className="rounded-xl bg-white border border-gray-200 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-lg bg-red-50 text-red-600 border border-red-100">
            <BookOpen className="w-4 h-4"/>
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Gợi ý từ vựng nâng cao (Band 7.5+)</h3>
            <p className="text-xs text-gray-500">Thay thế từ đơn giản bằng cụm từ học thuật hoặc tự nhiên hơn</p>
          </div>
        </div>

        {feedback.vocabulary_enhancements && feedback.vocabulary_enhancements.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {feedback.vocabulary_enhancements.map((vocab, idx) => (<div key={idx} className="p-4 rounded-lg bg-gray-50 border border-gray-200 hover:border-red-300 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-500 line-through">
                    {vocab.original_word}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                    Band 8.0+
                  </span>
                </div>
                <div className="text-sm font-bold text-red-700 mb-2 font-mono">
                  ➔ {vocab.recommended_upgrade}
                </div>
                <p className="text-xs text-gray-700 italic bg-white p-2.5 rounded border border-gray-200">
                  &ldquo;{vocab.usage_example}&rdquo;
                </p>
              </div>))}
          </div>) : (<p className="text-xs text-gray-500">Không có gợi ý từ vựng bổ sung.</p>)}
      </div>

      {/* 6. Band 8.0+ Model Answer */}
      <div className="rounded-xl bg-white border-l-4 border-l-red-600 border border-gray-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-red-600 text-white">
              <Award className="w-4 h-4"/>
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Bài nói tham khảo Band 8.0+</h3>
              <p className="text-xs text-gray-500">
                Viết lại câu trả lời chỉn chu hơn dựa trên chính ý tưởng bạn vừa nói
              </p>
            </div>
          </div>

          <button onClick={handleCopyModelAnswer} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 border border-gray-300 transition">
            {copied ? (<>
                <Check className="w-3.5 h-3.5 text-emerald-600"/>
                <span className="text-emerald-700 font-bold">Đã sao chép!</span>
              </>) : (<>
                <Copy className="w-3.5 h-3.5 text-gray-500"/>
                <span>Sao chép</span>
              </>)}
          </button>
        </div>

        <div className="p-4 rounded-lg bg-red-50/40 border border-red-100 text-sm leading-relaxed text-gray-800">
          {submission.model_answer}
        </div>
      </div>
    </div>);
};
