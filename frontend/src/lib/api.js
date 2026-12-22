// Địa chỉ Backend API (mặc định localhost:8000)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Hàm gọi API dùng fetch() thuần: tự gắn JWT token và xử lý lỗi chung
async function request(path, options = {}) {
  const headers = {};
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("ielts_ai_token");
    if (token) headers["Authorization"] = `Bearer ${token}`; // Gửi kèm vé JWT trong Header
  }
  // Chỉ đặt Content-Type JSON khi không phải FormData (upload file audio dùng multipart tự động)
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE_URL}/api/v1${path}`, { ...options, headers });

  // Nếu token hết hạn hoặc không hợp lệ (401) -> xóa phiên đăng nhập và đẩy về /login
  if (typeof window !== "undefined" && res.status === 401) {
    localStorage.removeItem("ielts_ai_token");
    localStorage.removeItem("ielts_ai_user");
    const p = window.location.pathname;
    if (p !== "/login" && p !== "/register" && p !== "/" && p !== "/admin/login") {
      window.location.href = "/login";
    }
  }

  if (res.status === 204) return undefined; // Mã 204 (Delete) không có nội dung JSON trả về

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.detail || "Có lỗi xảy ra");
    err.response = { status: res.status, data };
    throw err;
  }
  return data;
}

// Chuyển object tham số thành chuỗi query URL (ví dụ {part: 1} -> "?part=1")
function toQuery(params) {
  if (!params) return "";
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return qs ? `?${qs}` : "";
}

export const authApi = {
  register: (data) => request("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data) => request("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  getMe: () => request("/auth/me"),
};

export const questionApi = {
  getTopics: (part) => request(`/questions/topics${toQuery({ part })}`),
  getQuestions: (params) => request(`/questions${toQuery(params)}`),
  getQuestion: (id) => request(`/questions/${id}`),
};

export const practiceApi = {
  submit: (formData) => request("/practice/submit", { method: "POST", body: formData }),
};

export const historyApi = {
  getSubmissions: (params) => request(`/history/submissions${toQuery(params)}`),
  getSubmission: (id) => request(`/history/submissions/${id}`),
  getStats: () => request("/history/stats"),
};

export const profileApi = {
  getProfile: () => request("/profile"),
  updateProfile: (data) => request("/profile", { method: "PUT", body: JSON.stringify(data) }),
};

export const adminApi = {
  getStats: () => request("/admin/stats"),
  getUsers: () => request("/admin/users"),
  getSubmissions: () => request("/admin/submissions"),
  createTopic: (data) => request("/admin/topics", { method: "POST", body: JSON.stringify(data) }),
  updateTopic: (id, data) => request(`/admin/topics/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTopic: (id) => request(`/admin/topics/${id}`, { method: "DELETE" }),
  createQuestion: (data) => request("/admin/questions", { method: "POST", body: JSON.stringify(data) }),
  updateQuestion: (id, data) => request(`/admin/questions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteQuestion: (id) => request(`/admin/questions/${id}`, { method: "DELETE" }),
};
