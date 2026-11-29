import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : "/api",
  timeout: 120000, // AI generation can take a while
});

// Add authentication token to requests
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Let Axios set the correct Content-Type for FormData
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Normalise errors and handle expired sessions globally
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthCall = error.config?.url?.startsWith("/auth/login") ||
      error.config?.url?.startsWith("/auth/register");

    if ((status === 401 || status === 403) && !isAuthCall) {
      const message = error.response?.data?.message || "";
      // Expired/invalid token or suspended account → back to login
      if (status === 401 || message.toLowerCase().includes("suspended")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login?expired=1";
        }
      }
    }

    // Make the server message available as error.message
    const serverMessage =
      error.response?.data?.message || error.response?.data?.error;
    if (serverMessage) error.message = serverMessage;
    if (error.code === "ECONNABORTED") error.message = "The request timed out. Please try again.";
    if (!error.response && error.code === "ERR_NETWORK") {
      error.message = "Cannot reach the server. Is the backend running?";
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
