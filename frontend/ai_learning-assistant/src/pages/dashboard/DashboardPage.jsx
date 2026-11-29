import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import {
  FileText,
  Layers,
  ClipboardCheck,
  Target,
  Flame,
  RefreshCw,
  ArrowUpRight,
  Sparkles,
  Clock,
  Upload,
} from "lucide-react";

import progressService from "../../services/progressService";
import analyticsService from "../../services/analyticsService";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../../components/common/Spinner";
import StatCard from "../../components/common/StatCard";
import ProgressBar from "../../components/common/ProgressBar";
import EmptyState from "../../components/common/EmptyState";
import { ACTIVITY_LABELS, timeAgo } from "../../utils/format";

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

const priorityStyles = {
  high: "bg-rose-50 text-rose-ink",
  medium: "bg-marker-soft text-ink-800",
  low: "bg-leaf-50 text-leaf-700",
};

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recs, setRecs] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await progressService.getDashboardData();
      setData(response?.data ?? response);
    } catch (error) {
      toast.error(error.message || "Couldn't load the dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    analyticsService.getRecommendations().then(setRecs).catch(() => setRecs(null));
  }, []);

  if (loading) return <Spinner label="Loading your dashboard…" />;

  const o = data?.overview;
  if (!o) {
    return (
      <EmptyState
        title="The dashboard couldn't load"
        description="Check that the backend is running, then try again."
        buttonText="Try again"
        onActionClick={fetchDashboard}
      />
    );
  }

  const name = user?.username || user?.name || "there";
  const goalPct = Math.round((o.activeDaysThisWeek / (o.weeklyGoal || 5)) * 100);
  const docs = data.recentActivity?.documents || [];
  const quizzes = data.recentActivity?.quizzes || [];
  const feed = data.recentActivity?.feed || [];
  const isNewUser = o.totalDocuments === 0;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-ink-400">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="mt-1 text-[30px] font-bold leading-tight">
            {greeting()}, {name}
          </h1>
        </div>
        <button onClick={fetchDashboard} className="btn-secondary self-start sm:self-auto">
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {isNewUser ? (
        <div className="panel flex flex-col items-start gap-5 p-7 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink-950 text-marker">
            <Upload size={24} />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">Start with your first PDF</h2>
            <p className="mt-1 max-w-xl text-sm text-ink-400">
              Upload a course, a chapter or an article. You'll be able to chat with it, summarise it, and turn it into
              flashcards and quizzes.
            </p>
          </div>
          <Link to="/documents" className="btn-primary">Upload a document</Link>
        </div>
      ) : null}

      {/* Streak + weekly goal + chart */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
        <div className="panel relative overflow-hidden bg-ink-950 p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-ink-300">Study streak</p>
              <p className="mt-2 font-display text-5xl font-bold tabular-nums text-white">
                {o.studyStreak}
                <span className="ml-2 text-lg font-semibold text-ink-300">{o.studyStreak === 1 ? "day" : "days"}</span>
              </p>
              <p className="mt-1 text-xs text-ink-400">Longest: {o.longestStreak} days</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-marker text-ink-950">
              <Flame size={22} />
            </span>
          </div>

          <div className="mt-8">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-ink-300">Weekly goal</span>
              <span className="font-semibold text-white">
                {o.activeDaysThisWeek} / {o.weeklyGoal} days
              </span>
            </div>
            <ProgressBar value={goalPct} tone="marker" className="h-2 !bg-white/10" />
            <p className="mt-3 text-xs text-ink-400">
              {o.activeDaysThisWeek >= o.weeklyGoal
                ? "Goal reached this week. Nice work."
                : `${o.weeklyGoal - o.activeDaysThisWeek} more active ${o.weeklyGoal - o.activeDaysThisWeek === 1 ? "day" : "days"} to reach your goal.`}
            </p>
          </div>
        </div>

        <div className="panel p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="section-title">Last 7 days</h2>
              <p className="text-sm text-ink-400">Learning actions per day</p>
            </div>
            <Link to="/analytics" className="btn-ghost !px-3 !py-1.5 text-xs">
              Full analytics <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="mt-4 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekly} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#6f7b9c", fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: "#f3f5fa" }}
                  contentStyle={{ borderRadius: 12, border: "1px solid #e4e8f2", fontSize: 13 }}
                  formatter={(v) => [v, "Actions"]}
                />
                <Bar dataKey="count" radius={[8, 8, 8, 8]} maxBarSize={44}>
                  {data.weekly.map((d, i) => (
                    <Cell key={d.date} fill={i === data.weekly.length - 1 ? "#ffd84d" : d.count ? "#3a4fd6" : "#e4e8f2"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Documents" value={o.totalDocuments} hint="PDFs in your library" icon={FileText} tone="pen" />
        <StatCard label="Flashcards" value={o.totalFlashcards} hint={`${o.reviewedFlashcards} reviewed, ${o.starredFlashcards} starred`} icon={Layers} tone="leaf" />
        <StatCard label="Quizzes" value={o.totalQuizzes} hint={`${o.completedQuizzes} completed`} icon={ClipboardCheck} tone="ink" />
        <StatCard label="Average score" value={`${o.averageScore}%`} hint="Across completed quizzes" icon={Target} tone="marker" highlight />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Continue studying */}
        <div className="panel p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">Continue studying</h2>
            <Link to="/documents" className="text-sm font-semibold text-pen-600 hover:text-pen-700">All documents</Link>
          </div>
          {docs.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-400">Documents you open will show up here.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {docs.map((doc) => (
                <li key={doc._id}>
                  <Link to={`/documents/${doc._id}`} className="group flex items-center gap-4 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-pen-50 text-pen-600">
                      <FileText size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900 group-hover:text-pen-700">{doc.title}</p>
                      <p className="text-xs text-ink-400">Opened {timeAgo(doc.lastAccessed)}</p>
                    </div>
                    <ArrowUpRight size={16} className="text-ink-300 group-hover:text-pen-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {quizzes.length > 0 && (
            <>
              <h3 className="mb-2 mt-6 text-sm font-bold text-ink-700">Recent quizzes</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {quizzes.slice(0, 4).map((q) => {
                  const done = Boolean(q.completedAt);
                  const pct = done ? Math.round((q.score / (q.totalQuestions || 1)) * 100) : null;
                  return (
                    <li key={q._id}>
                      <Link
                        to={done ? `/quizzes/${q._id}/results` : `/quizzes/${q._id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 px-4 py-3 hover:border-ink-200 hover:bg-ink-50/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{q.documentId?.title || q.title}</p>
                          <p className="text-xs text-ink-400">{q.totalQuestions} questions</p>
                        </div>
                        {done ? (
                          <span className={`chip ${pct >= 70 ? "bg-leaf-50 text-leaf-700" : pct >= 50 ? "bg-marker-soft text-ink-800" : "bg-rose-50 text-rose-ink"}`}>{pct}%</span>
                        ) : (
                          <span className="chip bg-pen-50 text-pen-700">To do</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* Right column: AI picks + feed */}
        <div className="space-y-4">
          <div className="panel p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles size={17} className="text-pen-600" />
              <h2 className="section-title">Suggested next</h2>
            </div>
            {!recs ? (
              <div className="space-y-2">
                {[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-ink-50" />)}
              </div>
            ) : recs.items?.length ? (
              <ul className="space-y-2.5">
                {recs.items.slice(0, 3).map((r, i) => (
                  <li key={i} className="rounded-xl border border-ink-100 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold leading-snug">{r.title}</p>
                      <span className={`chip shrink-0 !py-0.5 capitalize ${priorityStyles[r.priority]}`}>{r.priority}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-400">{r.description}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-400">Study a little and recommendations will appear here.</p>
            )}
            <Link to="/analytics" className="btn-secondary mt-4 w-full">See all recommendations</Link>
          </div>

          <div className="panel p-6">
            <h2 className="section-title mb-4">Recent activity</h2>
            {feed.length === 0 ? (
              <p className="text-sm text-ink-400">Nothing yet. Your learning actions will be listed here.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-ink-100 pl-5">
                {feed.map((a) => (
                  <li key={a._id} className="relative">
                    <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-pen-500" />
                    <p className="text-sm font-medium text-ink-800">{ACTIVITY_LABELS[a.type] || a.type}</p>
                    <p className="flex items-center gap-1 text-xs text-ink-400">
                      {a.meta?.title && <span className="max-w-[180px] truncate">{a.meta.title}</span>}
                      <Clock size={11} /> {timeAgo(a.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
