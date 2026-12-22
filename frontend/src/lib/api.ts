import { AuthResponse, Question, Submission, StatsResponse, Topic, User } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Hàm gọi API dùng fetch() thuần (tự động gắn JWT token từ localStorage)
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("ielts_ai_token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE_URL}/api/v1${path}`, { ...options, headers });

  if (typeof window !== "undefined" && res.status === 401) {
    localStorage.removeItem("ielts_ai_token");
    localStorage.removeItem("ielts_ai_user");
    const p = window.location.pathname;
    if (p !== "/login" && p !== "/register" && p !== "/" && p !== "/admin/login") {
      window.location.href = "/login";
    }
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data.detail || "Có lỗi xảy ra");
    err.response = { status: res.status, data };
    throw err;
  }
  return data as T;
}

function toQuery(params?: Record<string, any>) {
  if (!params) return "";
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return qs ? `?${qs}` : "";
}

export const authApi = {
  register: (data: { email: string; password: string; full_name: string }) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  getMe: () => request<User>("/auth/me"),
};

export const questionApi = {
  getTopics: (part?: number) => request<Topic[]>(`/questions/topics${toQuery({ part })}`),
  getQuestions: (params?: { part?: number; topic_id?: number; search?: string }) =>
    request<Question[]>(`/questions${toQuery(params)}`),
  getQuestion: (id: number) => request<Question>(`/questions/${id}`),
};

export const practiceApi = {
  submit: (formData: FormData) =>
    request<Submission>("/practice/submit", { method: "POST", body: formData }),
};

export const historyApi = {
  getSubmissions: (params?: { limit?: number; offset?: number }) =>
    request<Submission[]>(`/history/submissions${toQuery(params)}`),
  getSubmission: (id: string) => request<Submission>(`/history/submissions/${id}`),
  getStats: () => request<StatsResponse>("/history/stats"),
};

export const profileApi = {
  getProfile: () => request<User>("/profile"),
  updateProfile: (data: { full_name?: string; target_band?: number }) =>
    request<User>("/profile", { method: "PUT", body: JSON.stringify(data) }),
};

export const adminApi = {
  getStats: () =>
    request<{ total_users: number; total_topics: number; total_questions: number; total_submissions: number; average_system_band: number }>("/admin/stats"),
  getUsers: () =>
    request<Array<{ id: string; email: string; full_name: string; target_band: number; is_admin: boolean; created_at: string; total_submissions: number }>>("/admin/users"),
  getSubmissions: () =>
    request<Array<{ id: string; user_id: string; user_name: string; user_email: string; question_id: number; question_text: string; part: number; audio_path: string; transcript: string; overall_band: number; fluency_score: number; lexical_score: number; grammar_score: number; model_answer: string; created_at: string }>>("/admin/submissions"),
  createTopic: (data: { title: string; part: number }) =>
    request<Topic>("/admin/topics", { method: "POST", body: JSON.stringify(data) }),
  updateTopic: (id: number, data: { title?: string; part?: number }) =>
    request<Topic>(`/admin/topics/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTopic: (id: number) =>
    request<void>(`/admin/topics/${id}`, { method: "DELETE" }),
  createQuestion: (data: { topic_id: number; question_text: string; cue_card_points?: string[]; sample_ideas?: string }) =>
    request<Question>("/admin/questions", { method: "POST", body: JSON.stringify(data) }),
  updateQuestion: (id: number, data: { topic_id?: number; question_text?: string; cue_card_points?: string[]; sample_ideas?: string }) =>
    request<Question>(`/admin/questions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteQuestion: (id: number) =>
    request<void>(`/admin/questions/${id}`, { method: "DELETE" }),
};
