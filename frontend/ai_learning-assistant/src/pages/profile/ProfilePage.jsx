import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { User, Mail, Lock, Eye, EyeOff, ShieldCheck, Calendar, FileText, Layers, ClipboardCheck, Target, Camera, Trash2 } from "lucide-react";

import authService from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../../components/common/Spinner";
import Button from "../../components/common/Button";
import { formatDate, initials } from "../../utils/format";

const MAX_AVATAR = 400 * 1024; // 400 KB (stored as a data URL)

const resizeImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const s = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState({ username: "", email: "", bio: "", weeklyGoal: 5, profileImage: null });
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    authService
      .getProfile()
      .then((res) => {
        const u = res.user;
        setProfile(u);
        setStats(res.stats);
        setForm({ username: u.username || "", email: u.email || "", bio: u.bio || "", weeklyGoal: u.weeklyGoal || 5, profileImage: u.profileImage || null });
      })
      .catch((error) => toast.error(error.message || "Couldn't load your profile."))
      .finally(() => setLoading(false));
  }, []);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file.");
    try {
      const dataUrl = await resizeImage(file);
      if (dataUrl.length > MAX_AVATAR * 1.4) return toast.error("This image is too large.");
      setForm((f) => ({ ...f, profileImage: dataUrl }));
    } catch {
      toast.error("Couldn't read this image.");
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (form.username.trim().length < 3) return toast.error("Username needs at least 3 characters.");
    try {
      setSaving(true);
      const res = await authService.updateProfile({
        username: form.username.trim(),
        email: form.email.trim(),
        bio: form.bio,
        weeklyGoal: Number(form.weeklyGoal),
        profileImage: form.profileImage,
      });
      setProfile(res.user);
      updateUser(res.user);
      toast.success("Profile saved.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 8) return toast.error("The new password needs at least 8 characters.");
    if (pw.newPassword !== pw.confirm) return toast.error("The new passwords don't match.");
    try {
      setChanging(true);
      await authService.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success("Password changed.");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Couldn't change the password.");
    } finally {
      setChanging(false);
    }
  };

  if (loading) return <Spinner label="Loading profile…" />;

  const p = profile || user || {};
  const isAdmin = p.role === "admin";
  const statItems = [
    [FileText, "Documents", stats?.documents ?? 0],
    [Layers, "Flashcard sets", stats?.flashcardSets ?? 0],
    [ClipboardCheck, "Quizzes", stats?.quizzes ?? 0],
    [Target, "Completed", stats?.completedQuizzes ?? 0],
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      {/* Identity card */}
      <aside className="space-y-4">
        <div className="panel overflow-hidden">
          <div className="h-20 bg-ink-950" />
          <div className="-mt-10 px-6 pb-6">
            <div className="relative w-fit">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-marker font-display text-2xl font-bold text-ink-950">
                {form.profileImage ? <img src={form.profileImage} alt="Profile" className="h-full w-full object-cover" /> : initials(p.username)}
              </div>
              <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 border-white bg-ink-900 text-white hover:bg-ink-800" title="Change photo">
                <Camera size={14} />
                <input type="file" accept="image/*" hidden onChange={onAvatar} />
              </label>
            </div>
            <h1 className="mt-4 text-xl font-bold">{p.username}</h1>
            <p className="text-sm text-ink-400">{p.email}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className={`chip ${isAdmin ? "bg-ink-900 text-marker" : "bg-pen-50 text-pen-700"}`}>
                {isAdmin && <ShieldCheck size={12} />}
                {isAdmin ? "Administrator" : "Student"}
              </span>
              <span className="chip bg-ink-50 text-ink-500">
                <Calendar size={12} /> Joined {formatDate(p.createdAt, { day: undefined })}
              </span>
            </div>
            {p.bio && <p className="mt-4 text-sm leading-relaxed text-ink-600">{p.bio}</p>}
          </div>
        </div>

        <div className="panel grid grid-cols-2 gap-px overflow-hidden bg-ink-100 p-0">
          {statItems.map(([Icon, label, value]) => (
            <div key={label} className="bg-white p-4">
              <Icon size={16} className="text-ink-300" />
              <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
              <p className="text-xs text-ink-400">{label}</p>
            </div>
          ))}
        </div>
      </aside>

      <div className="space-y-6">
        {/* Profile form */}
        <form onSubmit={saveProfile} className="panel p-6 sm:p-7">
          <h2 className="text-lg font-bold">Personal information</h2>
          <p className="text-sm text-ink-400">This is how you appear in the app.</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="username">Username</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
                <input id="username" className="field !pl-10" value={form.username} onChange={update("username")} />
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="email">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
                <input id="email" type="email" className="field !pl-10" value={form.email} onChange={update("email")} />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="bio">About you</label>
              <textarea id="bio" rows={3} maxLength={300} className="field resize-none" value={form.bio} onChange={update("bio")} placeholder="e.g. Computer science student preparing for finals" />
              <p className="mt-1 text-right text-xs text-ink-300">{form.bio.length}/300</p>
            </div>
            <div className="sm:col-span-2">
              <label className="field-label">Weekly study goal</label>
              <p className="mb-3 text-xs text-ink-400">How many days per week do you want to study? Your dashboard tracks it.</p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, weeklyGoal: n }))}
                    className={`h-10 w-12 rounded-xl text-sm font-bold transition-colors ${Number(form.weeklyGoal) === n ? "bg-ink-900 text-marker" : "border border-ink-200 bg-white text-ink-500 hover:border-ink-300"}`}
                  >
                    {n}
                  </button>
                ))}
                <span className="self-center pl-1 text-sm text-ink-400">days</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-5">
            {form.profileImage ? (
              <button type="button" className="btn-ghost text-xs" onClick={() => setForm((f) => ({ ...f, profileImage: null }))}>
                <Trash2 size={14} />
                Remove photo
              </button>
            ) : <span />}
            <Button type="submit" loading={saving}>Save changes</Button>
          </div>
        </form>

        {/* Password */}
        <form onSubmit={changePassword} className="panel p-6 sm:p-7">
          <h2 className="text-lg font-bold">Password</h2>
          <p className="text-sm text-ink-400">Use at least 8 characters. You'll stay signed in on this device.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ["currentPassword", "Current password", "current-password"],
              ["newPassword", "New password", "new-password"],
              ["confirm", "Confirm new password", "new-password"],
            ].map(([key, label, ac]) => (
              <div key={key}>
                <label className="field-label" htmlFor={key}>{label}</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
                  <input id={key} type={showPw ? "text" : "password"} autoComplete={ac} className="field !pl-10" value={pw[key]} onChange={(e) => setPw((s) => ({ ...s, [key]: e.target.value }))} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-ink-100 pt-5">
            <button type="button" className="btn-ghost text-xs" onClick={() => setShowPw((v) => !v)}>
              {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
              {showPw ? "Hide passwords" : "Show passwords"}
            </button>
            <Button type="submit" variant="ink" loading={changing} disabled={!pw.currentPassword || !pw.newPassword}>Change password</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
