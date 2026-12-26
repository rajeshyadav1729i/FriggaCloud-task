import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("taskflow_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getApiError = (error, fallback = "Something went wrong.") =>
  error.response?.data?.message || error.message || fallback;

export const authApi = {
  register: async (payload) => (await api.post("/auth/register", payload)).data,
  login: async (payload) => (await api.post("/auth/login", payload)).data,
};

export const taskApi = {
  list: async (params = {}, signal) =>
    (await api.get("/tasks", { params, signal })).data.tasks,
  create: async (payload) => (await api.post("/tasks", payload)).data.task,
  get: async (id) => (await api.get(`/tasks/${id}`)).data.task,
  update: async (id, payload) =>
    (await api.patch(`/tasks/${id}`, payload)).data.task,
  updateStatus: async (id, status) =>
    (await api.patch(`/tasks/${id}/status`, { status })).data.task,
  remove: async (id) => (await api.delete(`/tasks/${id}`)).data,
};

export default api;
