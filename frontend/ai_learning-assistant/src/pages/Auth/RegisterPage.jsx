import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, Eye, EyeOff, KeyRound, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";
import Button from "../../components/common/Button";
import AuthShell, { AuthField } from "./AuthShell";

const passwordStrength = (pw) => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
};

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];
const strengthColors = ["bg-ink-200", "bg-rose-ink", "bg-marker", "bg-pen-500", "bg-leaf-500"];

const RegisterPage = () => {
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "", adminCode: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();
  const strength = passwordStrength(form.password);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.username.trim().length < 3) return setError("Username needs at least 3 characters.");
    if (form.password.length < 8) return setError("Password needs at least 8 characters.");
    if (form.password !== form.confirm) return setError("The two passwords don't match.");

    setLoading(true);
    try {
      const payload = {
        username: form.username.trim(),
        email: form.email,
        password: form.password,
        ...(form.adminCode.trim() ? { adminCode: form.adminCode.trim() } : {}),
      };
      const { token, user } = await authService.registerWithPayload(payload);
      login(user, token);
      toast.success("Account created. Welcome!");
      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <h2 className="text-[28px] font-bold">Create your account</h2>
      <p className="mt-1.5 text-sm text-ink-400">Free, and ready in under a minute.</p>

      {error && (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <AuthField id="username" label="Username" icon={User} autoComplete="username" placeholder="e.g. sara_learns" value={form.username} onChange={update("username")} />
        <AuthField id="email" label="Email" icon={Mail} type="email" autoComplete="email" placeholder="you@university.edu" value={form.email} onChange={update("email")} />

        <div>
          <AuthField
            id="password"
            label="Password"
            icon={Lock}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={update("password")}
            right={
              <button type="button" className="btn-icon !h-8 !w-8" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
          {form.password && (
            <div className="mt-2 flex items-center gap-3">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-1 flex-1 rounded-full ${i <= strength ? strengthColors[strength] : "bg-ink-100"}`} />
                ))}
              </div>
              <span className="text-xs font-medium text-ink-400">{strengthLabels[strength]}</span>
            </div>
          )}
        </div>

        <AuthField id="confirm" label="Confirm password" icon={Lock} type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Repeat the password" value={form.confirm} onChange={update("confirm")} />

        <div>
          <button type="button" onClick={() => setShowAdmin((v) => !v)} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-400 hover:text-ink-700">
            I have an admin access code
            <ChevronDown size={14} className={`transition-transform ${showAdmin ? "rotate-180" : ""}`} />
          </button>
          {showAdmin && (
            <div className="mt-3">
              <AuthField id="adminCode" label="Admin access code" icon={KeyRound} placeholder="Provided by the platform owner" value={form.adminCode} onChange={update("adminCode")} />
            </div>
          )}
        </div>

        <Button type="submit" loading={loading} className="!mt-6 w-full !py-3">
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-400">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-pen-600 hover:text-pen-700">Sign in</Link>
      </p>
    </AuthShell>
  );
};

export default RegisterPage;
