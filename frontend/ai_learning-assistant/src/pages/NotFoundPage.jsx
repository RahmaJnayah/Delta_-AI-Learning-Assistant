import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NotFoundPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className={`flex items-center justify-center px-6 ${isAuthenticated ? "min-h-[65vh]" : "min-h-screen bg-paper"}`}>
      <div className="max-w-md text-center">
        {/* A torn notebook page with the error code highlighted */}
        <div className="relative mx-auto mb-8 w-56 rotate-[-3deg] rounded-xl border border-ink-100 bg-white px-6 pb-6 pt-8 text-left shadow-xl shadow-ink-900/5">
          <div className="absolute inset-x-0 top-0 flex justify-around">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="-mt-1.5 h-3 w-3 rounded-full border border-ink-200 bg-paper" />
            ))}
          </div>
          <p className="font-display text-6xl font-bold text-ink-900">
            <span className="marker">404</span>
          </p>
          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full rounded bg-ink-100" />
            <div className="h-1.5 w-4/5 rounded bg-ink-100" />
            <div className="h-1.5 w-2/3 rounded bg-ink-100" />
          </div>
        </div>

        <h1 className="text-2xl font-bold">This page isn't in your notes</h1>
        <p className="mt-2 text-sm text-ink-400">The link may be broken, or the page was moved or deleted.</p>

        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link to={isAuthenticated ? "/dashboard" : "/login"} className="btn-primary">
            <ArrowLeft size={15} />
            {isAuthenticated ? "Back to dashboard" : "Go to sign in"}
          </Link>
          {isAuthenticated && <Link to="/documents" className="btn-secondary">Open documents</Link>}
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
