
import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: "14px", background: "#172036", color: "#fff", fontSize: "14px" },
          success: { iconTheme: { primary: "#ffd84d", secondary: "#172036" } },
        }}
      />
      <App />
    </AuthProvider>
  </React.StrictMode>
);
