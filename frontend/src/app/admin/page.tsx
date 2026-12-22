"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AdminGuard } from "@/components/AdminGuard";
import { adminApi, questionApi } from "@/lib/api";
import { Question, Topic } from "@/types";
import {
  ShieldAlert,
  Users,
  BookOpen,
  FileText,
  Plus,
  Trash2,
  Edit,
  CheckCircle,
  X,
  Volume2,
  Pause,
  ArrowLeft,
  Loader2,
  Filter,
  BarChart,
  RotateCcw,
} from "lucide-react";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"questions" | "users">("questions");
  const [loading, setLoading] = useState(true);

  // Stats
  const [stats, setStats] = useState({
    total_users: 0,
    total_topics: 0,
    total_questions: 0,
    total_submissions: 0,
    average_system_band: 0.0,
  });

  // Questions and Topics
  const [questions, setQuestions] = useState<Question[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedPart, setSelectedPart] = useState<number | null>(null);

  // Users and Submissions
  const [usersList, setUsersList] = useState<any[]>([]);
  const [submissionsList, setSubmissionsList] = useState<any[]>([]);

  // Modals state
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Form state for Question
  const [formTopicId, setFormTopicId] = useState<number>(0);
  const [formQuestionText, setFormQuestionText] = useState("");
  const [formCueCardPoints, setFormCueCardPoints] = useState("");
  const [formSampleIdeas, setFormSampleIdeas] = useState("");

  // Form state for Topic
  const [formTopicTitle, setFormTopicTitle] = useState("");
  const [formTopicPart, setFormTopicPart] = useState<number>(1);

  // Audio playback for submissions list
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsData, topicsData, questionsData, usersData, subsData] = await Promise.all([
        adminApi.getStats(),
        questionApi.getTopics(),
        questionApi.getQuestions(),
        adminApi.getUsers(),
        adminApi.getSubmissions(),
      ]);

      setStats(statsData);
      setTopics(topicsData);
      setQuestions(questionsData);
      setUsersList(usersData);
      setSubmissionsList(subsData);

      if (topicsData.length > 0 && formTopicId === 0) {
        setFormTopicId(topicsData[0].id);
      }
    } catch (err) {
      console.error("Failed to load admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Filter questions by part
  const filteredQuestions = selectedPart
    ? questions.filter((q) => q.topic?.part === selectedPart)
    : questions;

  // Handlers for Question CRUD
  const handleOpenCreateQuestion = () => {
    setEditingQuestion(null);
    setFormQuestionText("");
    setFormCueCardPoints("");
    setFormSampleIdeas("");
    if (topics.length > 0) setFormTopicId(topics[0].id);
    setShowQuestionModal(true);
  };

  const handleOpenEditQuestion = (q: Question) => {
    setEditingQuestion(q);
    setFormTopicId(q.topic_id);
    setFormQuestionText(q.question_text);
    setFormCueCardPoints(q.cue_card_points ? q.cue_card_points.join("\n") : "");
    setFormSampleIdeas(q.sample_ideas || "");
    setShowQuestionModal(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestionText.trim() || !formTopicId) return;

    const pointsArray = formCueCardPoints
      .split("\n")
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    try {
      if (editingQuestion) {
        await adminApi.updateQuestion(editingQuestion.id, {
          topic_id: formTopicId,
          question_text: formQuestionText,
          cue_card_points: pointsArray.length > 0 ? pointsArray : undefined,
          sample_ideas: formSampleIdeas || undefined,
        });
        showToast("Cập nhật câu hỏi thành công!");
      } else {
        await adminApi.createQuestion({
          topic_id: formTopicId,
          question_text: formQuestionText,
          cue_card_points: pointsArray.length > 0 ? pointsArray : undefined,
          sample_ideas: formSampleIdeas || undefined,
        });
        showToast("Thêm mới câu hỏi thành công!");
      }
      setShowQuestionModal(false);
      loadAllData();
    } catch (err) {
      alert("Lỗi khi lưu câu hỏi: " + err);
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa câu hỏi này khỏi ngân hàng đề thi?")) return;
    try {
      await adminApi.deleteQuestion(id);
      showToast("Đã xóa câu hỏi.");
      loadAllData();
    } catch (err) {
      alert("Lỗi khi xóa câu hỏi: " + err);
    }
  };

  // Handlers for Topic CRUD
  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTopicTitle.trim()) return;

    try {
      await adminApi.createTopic({
        title: formTopicTitle.trim(),
        part: formTopicPart,
      });
      showToast("Đã tạo chủ đề mới!");
      setFormTopicTitle("");
      setShowTopicModal(false);
      loadAllData();
    } catch (err) {
      alert("Lỗi khi tạo chủ đề: " + err);
    }
  };

  const togglePlayAudio = (sub: any) => {
    if (!sub.audio_path) return;
    const fullUrl = sub.audio_path.startsWith("http")
      ? sub.audio_path
      : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}${sub.audio_path}`;

    if (playingAudioId === sub.id) {
      if (audioRef.current) audioRef.current.pause();
      setPlayingAudioId(null);
    } else {
      if (audioRef.current) audioRef.current.pause();
      const audio = new Audio(fullUrl);
      audioRef.current = audio;
      audio.play().catch((e) => console.warn("Audio playback failed:", e));
      setPlayingAudioId(sub.id);
      audio.onended = () => setPlayingAudioId(null);
    }
  };

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto space-y-6 pb-16 font-sans">
        {/* Toast Notification */}
        {notification && (
          <div className="fixed top-5 right-5 z-50 bg-[#166534] text-white px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 text-xs font-semibold animate-fadeIn">
            <CheckCircle className="w-4 h-4" />
            <span>{notification}</span>
          </div>
        )}

        {/* Header Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs font-bold mb-2">
              <ShieldAlert className="w-3.5 h-3.5 text-[#a6192e]" />
              <span>Phân hệ Quản trị Hệ thống (Admin Portal)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Quản Trị Phòng Thi IELTS Speaking
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Quản lý toàn diện ngân hàng câu hỏi Part 1, 2, 3 và theo dõi danh sách học viên thi thử.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs border border-gray-300 shadow-xs transition disabled:opacity-50"
              title="Tải lại dữ liệu hệ thống"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>

            <button
              onClick={() => setShowTopicModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs border border-gray-300 shadow-xs transition"
            >
              <Plus className="w-4 h-4 text-gray-600" />
              <span>Thêm Chủ đề</span>
            </button>

            <button
              onClick={handleOpenCreateQuestion}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-xs shadow-sm transition uppercase tracking-wide"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Câu hỏi mới</span>
            </button>
          </div>
        </div>

        {/* System Stats Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-gray-500 font-medium block">Tổng học viên</span>
              <span className="text-xl font-bold text-gray-900">{stats.total_users}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 text-[#a6192e] flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-gray-500 font-medium block">Tổng câu hỏi</span>
              <span className="text-xl font-bold text-gray-900">{stats.total_questions}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-gray-500 font-medium block">Tổng chủ đề (Topics)</span>
              <span className="text-xl font-bold text-gray-900">{stats.total_topics}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 text-green-700 flex items-center justify-center font-bold">
              <BarChart className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-gray-500 font-medium block">Số bài thi đã nộp</span>
              <span className="text-xl font-bold text-gray-900">{stats.total_submissions}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab("questions")}
            className={`pb-3 px-4 text-xs font-bold transition flex items-center gap-2 border-b-2 ${
              activeTab === "questions"
                ? "border-[#a6192e] text-[#a6192e]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Quản trị Đề thi & Chủ đề ({questions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={`pb-3 px-4 text-xs font-bold transition flex items-center gap-2 border-b-2 ${
              activeTab === "users"
                ? "border-[#a6192e] text-[#a6192e]"
                : "border-transparent text-gray-500 hover:text-gray-900"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Quản lý Học viên & Bài nộp ({usersList.length})</span>
          </button>
        </div>

        {/* TAB 1: QUESTION & TOPIC MANAGEMENT */}
        {activeTab === "questions" && (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> Lọc phần thi:
                </span>
                <button
                  onClick={() => setSelectedPart(null)}
                  className={`px-3 py-1 rounded text-xs font-semibold transition ${
                    selectedPart === null
                      ? "bg-[#a6192e] text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  Tất cả ({questions.length})
                </button>
                {[1, 2, 3].map((p) => (
                  <button
                    key={p}
                    onClick={() => setSelectedPart(p)}
                    className={`px-3 py-1 rounded text-xs font-semibold transition ${
                      selectedPart === p
                        ? "bg-[#a6192e] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    Part {p} ({questions.filter((q) => q.topic?.part === p).length})
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowTopicModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Chủ đề (Topic)</span>
                </button>

                <button
                  onClick={handleOpenCreateQuestion}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold shadow-xs transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Câu hỏi mới</span>
                </button>
              </div>
            </div>

            {/* Questions Table */}
            <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 w-16 text-center">Part</th>
                    <th className="py-3 px-3 w-40">Chủ đề (Topic)</th>
                    <th className="py-3 px-4">Nội dung câu hỏi đề thi</th>
                    <th className="py-3 px-4 hidden lg:table-cell">Gợi ý dàn bài (Cue Card / Ideas)</th>
                    <th className="py-3 px-4 w-28 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredQuestions.map((q) => (
                    <tr key={q.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            q.topic?.part === 1
                              ? "bg-[#fdf2f2] text-[#a6192e] border-[#fecaca]"
                              : q.topic?.part === 2
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-blue-50 text-blue-800 border-blue-200"
                          }`}
                        >
                          P{q.topic?.part || 1}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-semibold text-gray-800">
                        {q.topic?.title || `Topic #${q.topic_id}`}
                      </td>

                      <td className="py-3 px-4 font-medium text-gray-900 leading-relaxed">
                        {q.question_text}
                      </td>

                      <td className="py-3 px-4 text-gray-500 hidden lg:table-cell text-[11px]">
                        {q.cue_card_points && q.cue_card_points.length > 0 ? (
                          <span>Cue Card ({q.cue_card_points.length} ý)</span>
                        ) : q.sample_ideas ? (
                          <span className="line-clamp-1 italic">{q.sample_ideas}</span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditQuestion(q)}
                            title="Chỉnh sửa câu hỏi"
                            className="p-1.5 rounded text-blue-700 bg-blue-50 hover:bg-blue-100 transition"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteQuestion(q.id)}
                            title="Xóa câu hỏi này"
                            className="p-1.5 rounded text-red-700 bg-red-50 hover:bg-red-100 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: USERS & ALL SUBMISSIONS */}
        {activeTab === "users" && (
          <div className="space-y-6">
            {/* Users Table */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#a6192e]" />
                <span>Danh sách Tài khoản Học viên đăng ký</span>
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-2.5 px-3">Họ và tên</th>
                      <th className="py-2.5 px-3">Địa chỉ Email</th>
                      <th className="py-2.5 px-3 text-center">Target Band</th>
                      <th className="py-2.5 px-3 text-center">Số bài đã luyện</th>
                      <th className="py-2.5 px-3 text-center">Vai trò</th>
                      <th className="py-2.5 px-3 text-right">Ngày tham gia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50/70 transition">
                        <td className="py-3 px-3 font-bold text-gray-900">{u.full_name}</td>
                        <td className="py-3 px-3 text-gray-600 font-mono">{u.email}</td>
                        <td className="py-3 px-3 text-center font-bold text-[#a6192e] font-mono">
                          {u.target_band.toFixed(1)}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-gray-800">
                          {u.total_submissions} bài
                        </td>
                        <td className="py-3 px-3 text-center">
                          {u.is_admin ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#fdf2f2] text-[#a6192e] border border-[#fecaca]">
                              Admin
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600">
                              Học viên
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-gray-500 text-[11px]">
                          {u.created_at ? new Date(u.created_at).toLocaleDateString() : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Submissions Table */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#a6192e]" />
                <span>Toàn bộ Lịch sử Nộp bài thi trên Hệ thống ({submissionsList.length})</span>
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-2.5 px-3">Thí sinh</th>
                      <th className="py-2.5 px-2 text-center">Part</th>
                      <th className="py-2.5 px-3">Đề thi</th>
                      <th className="py-2.5 px-3 text-center">Overall</th>
                      <th className="py-2.5 px-2 text-center">FC</th>
                      <th className="py-2.5 px-2 text-center">LR</th>
                      <th className="py-2.5 px-2 text-center">GRA</th>
                      <th className="py-2.5 px-3 text-center">Nghe Audio</th>
                      <th className="py-2.5 px-3 text-right">Thời điểm nộp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {submissionsList.map((s) => (
                      <tr key={s.id} className="hover:bg-gray-50/70 transition">
                        <td className="py-3 px-3">
                          <span className="font-semibold text-gray-900 block">{s.user_name}</span>
                          <span className="text-[10px] text-gray-500 font-mono">{s.user_email}</span>
                        </td>
                        <td className="py-3 px-2 text-center font-bold text-[#a6192e]">P{s.part}</td>
                        <td className="py-3 px-3 max-w-xs truncate text-gray-800" title={s.question_text}>
                          {s.question_text}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-sm text-[#a6192e]">
                          {s.overall_band.toFixed(1)}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-gray-600">{s.fluency_score.toFixed(1)}</td>
                        <td className="py-3 px-2 text-center font-mono text-gray-600">{s.lexical_score.toFixed(1)}</td>
                        <td className="py-3 px-2 text-center font-mono text-gray-600">{s.grammar_score.toFixed(1)}</td>
                        <td className="py-3 px-3 text-center">
                          {s.audio_path ? (
                            <button
                              onClick={() => togglePlayAudio(s)}
                              className="p-1.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
                              title="Nghe file ghi âm thí sinh"
                            >
                              {playingAudioId === s.id ? (
                                <Pause className="w-3.5 h-3.5 text-[#a6192e]" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-gray-500 text-[11px] whitespace-nowrap">
                          {s.created_at ? new Date(s.created_at).toLocaleDateString() : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: CREATE / EDIT QUESTION */}
        {showQuestionModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h3 className="text-base font-bold text-gray-900">
                  {editingQuestion ? "Chỉnh sửa câu hỏi đề thi" : "Thêm câu hỏi mới vào ngân hàng đề thi"}
                </h3>
                <button
                  onClick={() => setShowQuestionModal(false)}
                  className="p-1 rounded text-gray-400 hover:text-gray-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveQuestion} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Chọn Chủ đề (Topic):
                  </label>
                  <select
                    value={formTopicId}
                    onChange={(e) => setFormTopicId(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-none focus:border-[#a6192e]"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        [Part {t.part}] {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nội dung câu hỏi đề thi: *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={formQuestionText}
                    onChange={(e) => setFormQuestionText(e.target.value)}
                    placeholder="Nhập nội dung câu hỏi IELTS Speaking..."
                    className="w-full p-2.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#a6192e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Gợi ý dàn bài Cue Card (Mỗi ý 1 dòng - Dành cho Part 2):
                  </label>
                  <textarea
                    rows={3}
                    value={formCueCardPoints}
                    onChange={(e) => setFormCueCardPoints(e.target.value)}
                    placeholder="Who this person is&#10;When you met them&#10;What they do&#10;Why they influence you"
                    className="w-full p-2.5 rounded-lg border border-gray-300 text-xs font-mono focus:outline-none focus:border-[#a6192e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Gợi ý ý tưởng trả lời (Sample Ideas / Idea Assistant):
                  </label>
                  <textarea
                    rows={3}
                    value={formSampleIdeas}
                    onChange={(e) => setFormSampleIdeas(e.target.value)}
                    placeholder="Gợi ý từ vựng học thuật, liên từ và góc độ trả lời khi thí sinh bị bí ý tưởng..."
                    className="w-full p-2.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#a6192e]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowQuestionModal(false)}
                    className="px-4 py-2 rounded text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold shadow-sm transition"
                  >
                    {editingQuestion ? "Lưu thay đổi" : "Tạo câu hỏi"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: CREATE TOPIC */}
        {showTopicModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h3 className="text-base font-bold text-gray-900">Thêm Chủ đề (Topic) mới</h3>
                <button
                  onClick={() => setShowTopicModal(false)}
                  className="p-1 rounded text-gray-400 hover:text-gray-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveTopic} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Tên chủ đề: *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTopicTitle}
                    onChange={(e) => setFormTopicTitle(e.target.value)}
                    placeholder="Ví dụ: Artificial Intelligence & Jobs"
                    className="w-full p-2.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#a6192e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Thuộc phần thi:
                  </label>
                  <select
                    value={formTopicPart}
                    onChange={(e) => setFormTopicPart(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-none focus:border-[#a6192e]"
                  >
                    <option value={1}>Part 1 - Phỏng vấn thường ngày</option>
                    <option value={2}>Part 2 - Thuyết trình Cue Card</option>
                    <option value={3}>Part 3 - Thảo luận chuyên sâu</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowTopicModal(false)}
                    className="px-4 py-2 rounded text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded bg-[#a6192e] hover:bg-[#871223] text-white text-xs font-bold shadow-sm transition"
                  >
                    Tạo chủ đề
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
