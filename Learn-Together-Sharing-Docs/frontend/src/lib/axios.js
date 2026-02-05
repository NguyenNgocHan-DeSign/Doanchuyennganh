import axios from "axios";

// ⭐ UPDATED: Sử dụng API Gateway thay vì backend monolithic
const BASE_URL = import.meta.env.MODE === "development" ? "http://localhost:5001/api" : "/api";

export const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send cookies with the request
});
