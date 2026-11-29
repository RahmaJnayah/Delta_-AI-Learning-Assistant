import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";
import Button from "../../components/common/Button";
import AuthShell, { AuthField } from "./AuthShell";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const { token, user } = await authService.login(email, password);
      login(user, token);
      toast.success(`Welcome back, ${user.username}!`);
      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.message || "Sign in failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <h2 className="text-[28px] font-bold">Sign in</h2>
      <p className="mt-1.5 text-sm text-ink-400">Pick up your studies where you left them.</p>

      {params.get("expired") && !error && (
        <p className="mt-6 rounded-xl border border-marker bg-marker-soft px-4 py-3 text-sm text-ink-800">
          Your session has ended. Sign in again to continue.
        </p>
      )}

      {error && (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <AuthField
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="you@university.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <AuthField
          id="password"
          label="Password"
          icon={Lock}
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          right={
            <button type="button" className="btn-icon !h-8 !w-8" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <Button type="submit" loading={loading} className="!mt-6 w-full !py-3">
          {loading ? "Signing in…" : "Sign in"}
          {!loading && <ArrowRight size={16} />}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-400">
        New here?{" "}
        <Link to="/register" className="font-semibold text-pen-600 hover:text-pen-700">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
};

export default LoginPage;
