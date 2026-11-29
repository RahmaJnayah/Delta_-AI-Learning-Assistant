import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, Cell } from "recharts";
import { Users, UserCheck, FileText, HardDrive, Sparkles, Target, RefreshCw, ShieldCheck, ArrowUpRight, Clock } from "lucide-react";

import adminService from "../../services/adminService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import StatCard from "../../components/common/StatCard";
import ProgressBar from "../../components/common/ProgressBar";
import { ACTIVITY_LABELS, formatBytes, initials, timeAgo } from "../../utils/format";

const tooltipStyle = { borderRadius: 12, border: "1px solid #e4e8f2", fontSize: 13 };
const axisTick = { fill: "#6f7b9c", fontSize: 12 };

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [s, a] = await Promise.all([adminService.getStats(), adminService.getActivity(12)]);
      setStats(s);
      setFeed(a || []);
    } catch (error) {
      toast.error(error.message || "Couldn't load platform statistics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !stats) return <Spinner label="Loading platform data…" />;
  if (!stats) return null;

  const { users, content, ai, timeline, topUsers, recentUsers } = stats;
  const maxAi = Math.max(1, ...ai.byType.map((x) => x.count));
  const docTotal = Math.max(1, content.documents);

  return (
    <div className="space-y-6">
      <PageHeader title="Admin overview" subtitle="Platform health, usage and growth across all users." icon={ShieldCheck}>
        <button onClick={load} className="btn-secondary" disabled={loading}>
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Users" value={users.total} hint={`+${users.new30} in 30 days`} icon={Users} tone="ink" />
        <StatCard label="Active this week" value={users.weeklyActive} hint={`${users.total ? Math.round((users.weeklyActive / users.total) * 100) : 0}% of all users`} icon={UserCheck} tone="leaf" />
        <StatCard label="Documents" value={content.documents} hint={`${content.documentsReady} ready, ${content.documentsFailed} failed`} icon={FileText} tone="pen" />
        <StatCard label="Storage used" value={formatBytes(content.storageBytes)} hint="Uploaded PDFs" icon={HardDrive} tone="ink" />
        <StatCard label="AI requests" value={ai.total.toLocaleString()} hint={`${ai.last30.toLocaleString()} in 30 days`} icon={Sparkles} tone="marker" highlight />
        <StatCard label="Avg. quiz score" value={`${content.averageScore}%`} hint={`${content.completedQuizzes} quizzes completed`} icon={Target} tone="leaf" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="panel p-6">
          <h2 className="section-title">Users over the last 30 days</h2>
          <p className="text-sm text-ink-400">Daily active users and sign-ups</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#eef0f6" />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} formatter={(v) => <span style={{ color: "#4e5a7c" }}>{v}</span>} />
                <Line type="monotone" dataKey="activeUsers" name="Active users" stroke="#3a4fd6" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="newUsers" name="New users" stroke="#129c8a" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="section-title">AI usage by feature</h2>
          <p className="mb-5 text-sm text-ink-400">All-time Gemini requests</p>
          <ul className="space-y-4">
            {ai.byType.map((t) => (
              <li key={t.type}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium text-ink-700">{t.label}</span>
                  <span className="font-bold tabular-nums">{t.count.toLocaleString()}</span>
                </div>
                <ProgressBar value={(t.count / maxAi) * 100} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="panel p-6">
          <h2 className="section-title">AI requests per day</h2>
          <div className="mt-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeline} margin={{ top: 8, right: 0, left: -26, bottom: 0 }}>
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={30} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f3f5fa" }} formatter={(v) => [v, "AI requests"]} />
                <Bar dataKey="aiRequests" radius={[4, 4, 0, 0]} maxBarSize={14}>
                  {timeline.map((d, i) => <Cell key={d.date} fill={i === timeline.length - 1 ? "#e0a800" : "#3a4fd6"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <h3 className="mb-3 mt-6 text-sm font-bold">Document processing</h3>
          <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            <span className="bg-leaf-500" style={{ width: `${(content.documentsReady / docTotal) * 100}%` }} />
            <span className="bg-marker" style={{ width: `${(content.documentsProcessing / docTotal) * 100}%` }} />
            <span className="bg-rose-ink" style={{ width: `${(content.documentsFailed / docTotal) * 100}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-leaf-500" />Ready {content.documentsReady}</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-marker" />Processing {content.documentsProcessing}</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-ink" />Failed {content.documentsFailed}</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-paper px-3 py-2.5"><p className="font-display text-lg font-bold">{content.flashcards.toLocaleString()}</p><p className="text-xs text-ink-400">flashcards in {content.flashcardSets} sets</p></div>
            <div className="rounded-xl bg-paper px-3 py-2.5"><p className="font-display text-lg font-bold">{content.quizzes.toLocaleString()}</p><p className="text-xs text-ink-400">quizzes generated</p></div>
          </div>
        </section>

        <section className="panel p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">Most active learners</h2>
            <span className="text-xs text-ink-400">30 days</span>
          </div>
          {topUsers.length === 0 ? (
            <p className="text-sm text-ink-400">No activity yet.</p>
          ) : (
            <ol className="space-y-3">
              {topUsers.map((u, i) => (
                <li key={u._id} className="flex items-center gap-3">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${i === 0 ? "bg-marker text-ink-950" : "bg-ink-50 text-ink-500"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{u.username}</p>
                    <p className="truncate text-xs text-ink-400">{u.email}</p>
                  </div>
                  <span className="text-sm font-bold tabular-nums">{u.actions}</span>
                </li>
              ))}
            </ol>
          )}

          <div className="mb-3 mt-7 flex items-center justify-between">
            <h3 className="text-sm font-bold">Newest accounts</h3>
            <Link to="/admin/users" className="inline-flex items-center gap-1 text-xs font-semibold text-pen-600">Manage <ArrowUpRight size={12} /></Link>
          </div>
          <ul className="space-y-2.5">
            {recentUsers.map((u) => (
              <li key={u._id} className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-[11px] font-bold text-marker">{initials(u.username)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{u.username}</p>
                  <p className="text-xs text-ink-400">{timeAgo(u.createdAt)}</p>
                </div>
                {u.role === "admin" && <span className="chip bg-ink-900 text-marker">Admin</span>}
                {!u.isActive && <span className="chip bg-rose-50 text-rose-ink">Suspended</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className="panel p-6">
          <h2 className="section-title mb-4">Live activity</h2>
          {feed.length === 0 ? (
            <p className="text-sm text-ink-400">No activity recorded yet.</p>
          ) : (
            <ol className="relative space-y-4 border-l border-ink-100 pl-5">
              {feed.map((a) => (
                <li key={a._id} className="relative">
                  <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-pen-500" />
                  <p className="text-sm">
                    <span className="font-semibold">{a.userId?.username || "Deleted user"}</span>{" "}
                    <span className="text-ink-500">{(() => { const l = ACTIVITY_LABELS[a.type] || a.type; return l.charAt(0).toLowerCase() + l.slice(1); })()}</span>
                  </p>
                  <p className="flex items-center gap-1 text-xs text-ink-400">
                    <Clock size={11} /> {timeAgo(a.createdAt)}{a.meta?.title && <span className="truncate">, {a.meta.title}</span>}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
