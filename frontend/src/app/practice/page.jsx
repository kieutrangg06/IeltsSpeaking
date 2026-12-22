// Trang Ngân hàng Đề thi (/practice) — lọc theo Part 1/2/3, chủ đề và tìm kiếm câu hỏi
"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/AppLayout";
import { questionApi } from "@/lib/api";
import { Search, BookOpen, Loader2, ListFilter, Mic, ChevronRight, Bookmark } from "lucide-react";

// Thẻ hiển thị 1 câu hỏi IELTS (gộp trực tiếp vào trang practice để giảm số file)
function QuestionCard({ question }) {
    const part = question.topic?.part || 1;
    const badge = part === 1
        ? { label: "Part 1 (Hỏi đáp ngắn)", bg: "bg-[#fdf2f2]", text: "text-[#a6192e]", border: "border-[#fecaca]" }
        : part === 2
        ? { label: "Part 2 (Cue Card)", bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200" }
        : { label: "Part 3 (Thảo luận sâu)", bg: "bg-blue-50", text: "text-blue-800", border: "border-blue-200" };
    return (<div className="rounded-xl bg-white border border-gray-200 p-5 hover:border-[#a6192e] hover:shadow-md transition flex flex-col justify-between font-sans">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>{badge.label}</span>
          {question.topic && (<span className="text-xs text-gray-500 font-medium flex items-center gap-1"><Bookmark className="w-3.5 h-3.5 text-gray-400"/>{question.topic.title}</span>)}
        </div>
        <h3 className="text-sm sm:text-base font-bold text-gray-900 line-clamp-3 leading-snug">{question.question_text}</h3>
        {question.cue_card_points && Array.isArray(question.cue_card_points) && (<ul className="mt-3 space-y-1 pl-4 list-disc text-xs text-gray-600">
            {question.cue_card_points.slice(0, 3).map((pt, i) => (<li key={i}>{pt}</li>))}
          </ul>)}
      </div>
      <div className="mt-5 pt-3.5 border-t border-gray-100 flex items-center justify-between">
        <span className="text-[11px] text-gray-500 font-medium">{part === 1 ? "45s trả lời" : part === 2 ? "1p chuẩn bị + 2p nói" : "60s trả lời"}</span>
        <Link href={`/practice/${question.id}`} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold transition uppercase tracking-wide">
          <Mic className="w-3.5 h-3.5"/><span>Vào phòng thi</span><ChevronRight className="w-3.5 h-3.5"/>
        </Link>
      </div>
    </div>);
}
export default function PracticeQuestionBankPage() {
    const [questions, setQuestions] = useState([]);
    const [topics, setTopics] = useState([]);
    const [loading, setLoading] = useState(true);
    // Filters
    const [selectedPart, setSelectedPart] = useState(null);
    const [selectedTopicId, setSelectedTopicId] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    // Tải danh sách chủ đề 1 lần khi mở trang
    useEffect(() => {
        const fetchTopics = async () => {
            try {
                const topicList = await questionApi.getTopics();
                setTopics(topicList);
            }
            catch (err) {
                console.error("Failed to fetch topics:", err);
            }
        };
        fetchTopics();
    }, []);
    // Gọi API lọc câu hỏi mỗi khi đổi Part, Topic hoặc gõ tìm kiếm (trễ 250ms để tránh gọi liên tục)
    useEffect(() => {
        const fetchQuestions = async () => {
            setLoading(true);
            try {
                const params = {};
                if (selectedPart !== null)
                    params.part = selectedPart;
                if (selectedTopicId !== null)
                    params.topic_id = selectedTopicId;
                if (searchQuery.trim())
                    params.search = searchQuery.trim();
                const data = await questionApi.getQuestions(params);
                setQuestions(data);
            }
            catch (err) {
                console.error("Failed to fetch questions:", err);
            }
            finally {
                setLoading(false);
            }
        };
        const debounce = setTimeout(fetchQuestions, 250);
        return () => clearTimeout(debounce);
    }, [selectedPart, selectedTopicId, searchQuery]);
    const filteredTopics = selectedPart
        ? topics.filter((t) => t.part === selectedPart)
        : topics;
    return (<AuthGuard>
      <div className="space-y-6 animate-fadeIn pb-12 font-sans">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs font-semibold mb-2">
              <ListFilter className="w-3.5 h-3.5 text-[#a6192e]"/>
              <span>Ngân hàng Đề thi IELTS Chuẩn</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Phòng Luyện Thi IELTS Speaking
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Chọn câu hỏi từ Part 1, Part 2 hoặc Part 3 để bắt đầu quá trình mô phỏng thi nói trực tiếp.
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-gray-200 space-y-4 shadow-sm">
          {/* Part Selection Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mr-1">
              Phần thi:
            </span>
            {[
            { label: "Tất cả các phần", value: null },
            { label: "Part 1 (Hỏi đáp ngắn - 45s)", value: 1 },
            { label: "Part 2 (Cue Card 2 phút)", value: 2 },
            { label: "Part 3 (Thảo luận sâu - 60s)", value: 3 },
        ].map((p) => {
            const active = selectedPart === p.value;
            return (<button key={p.label} onClick={() => {
                    setSelectedPart(p.value);
                    setSelectedTopicId(null);
                }} className={`px-3.5 py-1.5 rounded text-xs font-bold transition uppercase tracking-wide ${active
                    ? "bg-[#a6192e] text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
                  {p.label}
                </button>);
        })}
          </div>

          {/* Search and Topic Dropdown */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-3 border-t border-gray-100">
            {/* Search input */}
            <div className="sm:col-span-8 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5"/>
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Tìm kiếm theo từ khóa (technology, study, hometown, memory, work)..." className="w-full pl-9 pr-4 py-2 rounded border border-gray-300 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"/>
            </div>

            {/* Topic Filter Dropdown */}
            <div className="sm:col-span-4 relative">
              <select value={selectedTopicId ?? ""} onChange={(e) => setSelectedTopicId(e.target.value ? Number(e.target.value) : null)} className="w-full px-3 py-2 rounded border border-gray-300 text-xs sm:text-sm text-gray-800 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition cursor-pointer">
                <option value="">Tất cả chủ đề ({filteredTopics.length})</option>
                {filteredTopics.map((topic) => (<option key={topic.id} value={topic.id}>
                    Part {topic.part}: {topic.title}
                  </option>))}
              </select>
            </div>
          </div>
        </div>

        {/* Questions Grid */}
        {loading ? (<div className="flex flex-col items-center justify-center py-20 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#a6192e] mb-2"/>
            <span className="text-xs">Đang tải danh sách câu hỏi...</span>
          </div>) : questions.length > 0 ? (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {questions.map((q) => (<QuestionCard key={q.id} question={q}/>))}
          </div>) : (<div className="p-12 text-center rounded-xl bg-white border border-dashed border-gray-300 text-gray-500">
            <BookOpen className="w-8 h-8 mx-auto mb-3 text-gray-400"/>
            <h3 className="text-sm font-semibold text-gray-800">Không tìm thấy câu hỏi phù hợp</h3>
            <p className="text-xs text-gray-500 mt-1">Hãy thử xóa bộ lọc tìm kiếm hoặc chọn &quot;Tất cả các phần&quot;.</p>
          </div>)}
      </div>
    </AuthGuard>);
}
