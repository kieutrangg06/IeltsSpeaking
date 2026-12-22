import axios from "axios";
import { AuthResponse, Question, Submission, StatsResponse, Topic, User } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor to inject JWT token from localStorage
apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("ielts_ai_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Interceptor to handle 401 errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined" && error.response?.status === 401) {
      localStorage.removeItem("ielts_ai_token");
      localStorage.removeItem("ielts_ai_user");
      // Do not hard redirect if already on login/register/landing
      const pathname = window.location.pathname;
      if (pathname !== "/login" && pathname !== "/register" && pathname !== "/") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: async (data: { email: string; password: string; full_name: string }): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>("/auth/register", data);
    return res.data;
  },
  login: async (data: { email: string; password: string }): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>("/auth/login", data);
    return res.data;
  },
  getMe: async (): Promise<User> => {
    const res = await apiClient.get<User>("/auth/me");
    return res.data;
  },
};

export const questionApi = {
  getTopics: async (part?: number): Promise<Topic[]> => {
    const res = await apiClient.get<Topic[]>("/questions/topics", { params: { part } });
    return res.data;
  },
  getQuestions: async (params?: { part?: number; topic_id?: number; search?: string }): Promise<Question[]> => {
    const res = await apiClient.get<Question[]>("/questions", { params });
    return res.data;
  },
  getQuestion: async (id: number): Promise<Question> => {
    const res = await apiClient.get<Question>(`/questions/${id}`);
    return res.data;
  },
};

export const practiceApi = {
  submit: async (formData: FormData): Promise<Submission> => {
    const res = await apiClient.post<Submission>("/practice/submit", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  },
};

export const historyApi = {
  getSubmissions: async (params?: { limit?: number; offset?: number }): Promise<Submission[]> => {
    const res = await apiClient.get<Submission[]>("/history/submissions", { params });
    return res.data;
  },
  getSubmission: async (id: string): Promise<Submission> => {
    const res = await apiClient.get<Submission>(`/history/submissions/${id}`);
    return res.data;
  },
  getStats: async (): Promise<StatsResponse> => {
    const res = await apiClient.get<StatsResponse>("/history/stats");
    return res.data;
  },
};

export const profileApi = {
  getProfile: async (): Promise<User> => {
    const res = await apiClient.get<User>("/profile");
    return res.data;
  },
  updateProfile: async (data: { full_name?: string; target_band?: number }): Promise<User> => {
    const res = await apiClient.put<User>("/profile", data);
    return res.data;
  },
};

export const adminApi = {
  getStats: async () => {
    const res = await apiClient.get<{
      total_users: number;
      total_topics: number;
      total_questions: number;
      total_submissions: number;
      average_system_band: number;
    }>("/admin/stats");
    return res.data;
  },
  getUsers: async () => {
    const res = await apiClient.get<
      Array<{
        id: string;
        email: string;
        full_name: string;
        target_band: number;
        is_admin: boolean;
        created_at: string;
        total_submissions: number;
      }>
    >("/admin/users");
    return res.data;
  },
  getSubmissions: async () => {
    const res = await apiClient.get<
      Array<{
        id: string;
        user_id: string;
        user_name: string;
        user_email: string;
        question_id: number;
        question_text: string;
        part: number;
        audio_path: string;
        transcript: string;
        overall_band: number;
        fluency_score: number;
        lexical_score: number;
        grammar_score: number;
        model_answer: string;
        created_at: string;
      }>
    >("/admin/submissions");
    return res.data;
  },
  createTopic: async (data: { title: string; part: number }) => {
    const res = await apiClient.post<Topic>("/admin/topics", data);
    return res.data;
  },
  updateTopic: async (id: number, data: { title?: string; part?: number }) => {
    const res = await apiClient.put<Topic>(`/admin/topics/${id}`, data);
    return res.data;
  },
  deleteTopic: async (id: number) => {
    await apiClient.delete(`/admin/topics/${id}`);
  },
  createQuestion: async (data: {
    topic_id: number;
    question_text: string;
    cue_card_points?: string[];
    sample_ideas?: string;
  }) => {
    const res = await apiClient.post<Question>("/admin/questions", data);
    return res.data;
  },
  updateQuestion: async (
    id: number,
    data: {
      topic_id?: number;
      question_text?: string;
      cue_card_points?: string[];
      sample_ideas?: string;
    }
  ) => {
    const res = await apiClient.put<Question>(`/admin/questions/${id}`, data);
    return res.data;
  },
  deleteQuestion: async (id: number) => {
    await apiClient.delete(`/admin/questions/${id}`);
  },
};

