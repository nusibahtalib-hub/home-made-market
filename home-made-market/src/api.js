import axios from "axios";

export const BASE_URL = "http://localhost:5000/api";
/* Uploaded images are served by the same server, outside /api */
export const FILES_URL = BASE_URL.replace(/\/api$/, "");
export const imgSrc = (path) => (path ? `${FILES_URL}${path}` : null);

const api = axios.create({ baseURL: BASE_URL });

/* Attach the seller token (if any) to every request */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sellerToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
