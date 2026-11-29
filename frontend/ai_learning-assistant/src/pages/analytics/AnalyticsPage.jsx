import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  Sparkles,
  RefreshCw,
  Flame,
  Target,
  ClipboardCheck,
  Brain,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Upload,
  Library,
  Trophy,
  Layers,
  Lock,
  ArrowUpRight,
  Lightbulb,
} from "lucide-react";

import analyticsService from "../../services/analyticsService";
import PageHeader from "../../components/common/PageHeader";
import Spinner from "../../components/common/Spinner";
import StatCard from "../../components/common/StatCard";
import ProgressBar from "../../components/common/ProgressBar";
import EmptyState from "../../components/common/EmptyState";
import { timeAgo } from "../../utils/format";

// Validated categorical order (dataviz validator: all checks pass, light mode)
const SERIES = {
  ai: { color: "#3a4fd6", label: "AI tools" },
  quizzes: { color: "#129c8a", label: "Quizzes" },
  flashcards: { color: "#e0a800", label: "Card reviews" },
  documents: { color: "#9b5de5", label: "Documents" },
};

const tooltipStyle = { borderRadius: 12, border: "1px solid #e4e8f2", fontSize: 13, boxShadow: "0 8px 24px rgba(23,32,54,.08)" };
const axisTick = { fill: "#6f7b9c", fontSize: 12 };

const BADGE_ICONS = { upload: Upload, library: Library, clipboard: ClipboardCheck, trophy: Trophy, target: Target, layers: Layers, brain: Brain, sparkles: Sparkles, flame: Flame };

const STATUS = {
  strong: ["Strong", "bg-leaf-50 text-leaf-700"],
  progressing: ["Progressing", "bg-pen-50 text-pen-700"],
  needs_work: ["Needs work", "bg-rose-50 text-rose-ink"],
  not_started: ["Not started", "bg-ink-50 text-ink-500"],
};

const PRIORITY = {
  high: "bg-rose-50 text-rose-ink",
  medium: "bg-marker-soft text-ink-800",
  low: "bg-leaf-50 text-leaf-700",
};

const recLink = (r) => {
  const doc = r.documentId ? `/documents/${r.documentId}` : null;
  switch (r.type) {
    case "quiz": return doc ? `${doc}?tab=quizzes` : "/quizzes";
    case "flashcards": return doc ? `${doc}?tab=flashcards` : "/flashcards";
    case "review": return r.setId ? `/flashcards/${r.setId}` : doc ? `${doc}?tab=flashcards` : "/flashcards";
    case "concept": return doc ? `${doc}?tab=ai-actions` : "/documents";
    default: return "/documents";
  }
};

const HEAT = ["#eef0f6", "#c3cffd", "#7086f4", "#3a4fd6", "#273270"]; // one hue, light → dark

const Heatmap = ({ days }) => {
  const max = Math.max(1, ...days.map((d) => d.count));
  const level = (c) => (c === 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  // pad the start so the first column begins on Sunday
  const padded = [...Array(days[0]?.weekday || 0).fill(null), ...days];
  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7));
  const total = days.reduce((s, d) => s + d.count, 0);
  const activeDays = days.filter((d) => d.count > 0).length;

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-[3px]">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {Array.from({ length: 7 }).map((_, di) => {
                const d = week[di];
                if (!d) return <span key={di} className="h-3.5 w-3.5" />;
                return (
                  <span
                    key={di}
                    title={`${d.date}: ${d.count} ${d.count === 1 ? "action" : "actions"}`}
                    className="h-3.5 w-3.5 rounded-[4px] transition-transform hover:scale-125"
                    style={{ background: HEAT[level(d.count)] }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-400">
        <span>{total} actions on {activeDays} days in the last 16 weeks</span>
        <span className="flex items-center gap-1">
          Less {HEAT.map((c) => <span key={c} className="h-3 w-3 rounded-[3px]" style={{ background: c }} />)} More
        </span>
      </div>
    </div>
  );
};

const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recs, setRecs] = useState(null);
  const [recsLoading, setRecsLoading] = useState(true);

  const loadRecs = async (refresh = false) => {
    try {
      setRecsLoading(true);
      setRecs(await analyticsService.getRecommendations(refresh));
      if (refresh) toast.success("Recommendations updated.");
    } catch (error) {
      toast.error(error.message || "Couldn't load recommendations.");
    } finally {
      setRecsLoading(false);
    }
  };

  useEffect(() => {
    analyticsService
      .getOverview()
      .then(setData)
      .catch((error) => toast.error(error.message || "Couldn't load analytics."))
      .finally(() => setLoading(false));
    loadRecs();
  }, []);

  if (loading) return <Spinner label="Crunching your learning data…" />;
  if (!data) return <EmptyState title="Analytics are unavailable" description="Check that the backend is running and reload the page." />;

  const { kpis, gamification: g, scoreTrend, heatmap, daily, timeOfDay, difficultyPerformance, documentPerformance, weakQuestions } = data;
  const unlocked = g.badges.filter((b) => b.unlocked).length;
  const topPeriod = [...timeOfDay].sort((a, b) => b.count - a.count)[0];

  return (
    <div className="space-y-6">
      <PageHeader title="Learning analytics" subtitle="How you study, what you've mastered, and what to work on next." />

      {/* Level + AI coach */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <section className="panel bg-ink-950 p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-ink-300">Learner level</p>
              <p className="mt-1 font-display text-5xl font-bold">{g.level}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-bold tabular-nums text-marker">{g.xp.toLocaleString()} XP</p>
              <p className="text-xs text-ink-400">{(g.nextLevelXp - g.xp).toLocaleString()} XP to level {g.level + 1}</p>
            </div>
          </div>
          <ProgressBar value={g.levelProgress} tone="marker" className="mt-5 h-2 !bg-white/10" />

          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm font-semibold">Badges</p>
            <p className="text-xs text-ink-400">{unlocked} of {g.badges.length} unlocked</p>
          </div>
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-3 2xl:grid-cols-5">
            {g.badges.map((b) => {
              const Icon = BADGE_ICONS[b.icon] || Trophy;
              return (
                <li key={b.id} title={`${b.name}: ${b.description}`} className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-center ${b.unlocked ? "bg-white/[0.07]" : "bg-white/[0.02] opacity-50"}`}>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${b.unlocked ? "bg-marker text-ink-950" : "bg-white/10 text-ink-400"}`}>
                    {b.unlocked ? <Icon size={17} /> : <Lock size={15} />}
                  </span>
                  <span className="text-[11px] font-medium leading-tight text-ink-200">{b.name}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pen-600 text-white">
                <Sparkles size={17} />
              </span>
              <div>
                <h2 className="section-title leading-tight">Your AI study coach</h2>
                <p className="text-xs text-ink-400">
                  {recs?.source === "gemini" ? "Personalised by Gemini from your results" : "Based on your learning data"}
                  {recs?.generatedAt && `, updated ${timeAgo(recs.generatedAt)}`}
                </p>
              </div>
            </div>
            <button onClick={() => loadRecs(true)} disabled={recsLoading} className="btn-secondary !py-2 text-xs">
              <RefreshCw size={14} className={recsLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {recsLoading && !recs ? (
            <div className="mt-5 space-y-2.5">
              {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-ink-50" />)}
            </div>
          ) : (
            <>
              {recs?.insight && (
                <p className="mt-5 rounded-xl bg-marker-soft/70 px-4 py-3 text-sm leading-relaxed text-ink-800">{recs.insight}</p>
              )}
              <ul className={`mt-4 grid gap-2.5 sm:grid-cols-2 ${recsLoading ? "opacity-50" : ""}`}>
                {(recs?.items || []).map((r, i) => (
                  <li key={i} className="flex flex-col rounded-xl border border-ink-100 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold leading-snug">{r.title}</p>
                      <span className={`chip shrink-0 !py-0.5 capitalize ${PRIORITY[r.priority]}`}>{r.priority}</span>
                    </div>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-ink-500">{r.description}</p>
                    <Link to={recLink(r)} className="mt-3 inline-flex items-center gap-1 self-start text-xs font-bold text-pen-600 hover:text-pen-700">
                      {r.actionLabel || "Start"} <ArrowUpRight size={13} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Current streak" value={`${kpis.currentStreak} d`} hint={`Best: ${kpis.longestStreak} days`} icon={Flame} tone="marker" />
        <StatCard label="Average score" value={`${kpis.averageScore}%`} hint={`Best: ${kpis.bestScore}%`} icon={Target} tone="pen" highlight />
        <StatCard
          label="Trend"
          value={kpis.improvement === null ? "—" : `${kpis.improvement > 0 ? "+" : ""}${kpis.improvement} pts`}
          hint={kpis.improvement === null ? "Needs 4+ quizzes" : "Recent vs earlier quizzes"}
          icon={kpis.improvement !== null && kpis.improvement < 0 ? TrendingDown : TrendingUp}
          tone={kpis.improvement !== null && kpis.improvement < 0 ? "rose" : "leaf"}
        />
        <StatCard label="Quizzes done" value={kpis.quizzesCompleted} icon={ClipboardCheck} tone="ink" />
        <StatCard label="Cards mastered" value={kpis.masteredCards} hint={`of ${kpis.totalCards} cards`} icon={Brain} tone="leaf" />
        <StatCard label="AI interactions" value={kpis.aiInteractions} hint={`${kpis.studyDays} study days`} icon={MessageSquare} tone="pen" />
      </div>

      {/* Score trend + heatmap */}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="panel p-6">
          <h2 className="section-title">Quiz score trend</h2>
          <p className="text-sm text-ink-400">Your last {scoreTrend.length} completed quizzes</p>
          {scoreTrend.length < 2 ? (
            <p className="flex h-56 items-center justify-center text-center text-sm text-ink-400">Complete at least two quizzes to see your trend.</p>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3a4fd6" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#3a4fd6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#eef0f6" />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={16} />
                  <YAxis domain={[0, 100]} tick={axisTick} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, "Score"]} labelFormatter={(_, p) => p?.[0]?.payload?.title || ""} />
                  <Area type="monotone" dataKey="score" stroke="#3a4fd6" strokeWidth={2} fill="url(#scoreFill)" dot={{ r: 4, fill: "#fff", stroke: "#3a4fd6", strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="panel p-6">
          <h2 className="section-title">Study calendar</h2>
          <p className="mb-5 text-sm text-ink-400">
            Each square is a day.{topPeriod?.count ? ` You study most in the ${topPeriod.name.toLowerCase()}.` : ""}
          </p>
          <Heatmap days={heatmap} />
          <div className="mt-6 grid grid-cols-4 gap-2">
            {timeOfDay.map((t) => {
              const max = Math.max(1, ...timeOfDay.map((x) => x.count));
              return (
                <div key={t.name} className="rounded-xl bg-paper px-3 py-2.5">
                  <p className="text-xs font-semibold text-ink-700">{t.name}</p>
                  <p className="text-[11px] text-ink-400">{t.range}</p>
                  <ProgressBar value={(t.count / max) * 100} className="mt-2 h-1.5" />
                  <p className="mt-1 text-[11px] tabular-nums text-ink-500">{t.count}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Daily activity */}
      <section className="panel p-6">
        <h2 className="section-title">Activity over the last 30 days</h2>
        <p className="text-sm text-ink-400">What kind of studying you did each day</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 8, left: -22, bottom: 0 }} barCategoryGap="22%">
              <CartesianGrid vertical={false} stroke="#eef0f6" />
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={20} />
              <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f3f5fa" }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} formatter={(v) => <span style={{ color: "#4e5a7c" }}>{v}</span>} />
              {Object.entries(SERIES).map(([key, s], i, arr) => (
                <Bar key={key} dataKey={key} name={s.label} stackId="a" fill={s.color} stroke="#fff" strokeWidth={1} radius={i === arr.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={22} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Difficulty + documents */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="panel p-6">
          <h2 className="section-title">Accuracy by difficulty</h2>
          <p className="mb-5 text-sm text-ink-400">Share of correct answers</p>
          <ul className="space-y-5">
            {difficultyPerformance.map((d) => (
              <li key={d.level}>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="text-sm font-semibold capitalize text-ink-800">{d.level}</span>
                  <span className="text-sm tabular-nums text-ink-500">
                    <span className="font-bold text-ink-900">{d.total ? `${d.accuracy}%` : "—"}</span> ({d.correct}/{d.total})
                  </span>
                </div>
                <ProgressBar value={d.accuracy} tone={d.level === "easy" ? "leaf" : d.level === "medium" ? "pen" : "ink"} className="h-2.5" />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-ink-400">
            Below 60% on a level? Use <b>Explain a concept</b> on the questions you missed, then retake the quiz.
          </p>
        </section>

        <section className="panel overflow-hidden">
          <div className="p-6 pb-3">
            <h2 className="section-title">Mastery by document</h2>
            <p className="text-sm text-ink-400">Combines quiz scores (60%) and flashcard progress (40%)</p>
          </div>
          {documentPerformance.length === 0 ? (
            <p className="px-6 pb-8 text-sm text-ink-400">Upload a document to start tracking mastery.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead>
                  <tr className="border-y border-ink-100 bg-paper/60 text-left text-xs text-ink-400">
                    <th className="px-6 py-2.5 font-semibold">Document</th>
                    <th className="px-3 py-2.5 font-semibold">Mastery</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Avg. quiz</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Cards reviewed</th>
                    <th className="px-6 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {documentPerformance.map((d) => (
                    <tr key={d.documentId} className="hover:bg-paper/50">
                      <td className="max-w-[240px] px-6 py-3">
                        <Link to={`/documents/${d.documentId}`} className="block truncate font-semibold text-ink-900 hover:text-pen-700">{d.title}</Link>
                        <span className="text-xs text-ink-400">{d.quizzesTaken} quizzes, {d.chats} questions asked</span>
                      </td>
                      <td className="w-40 px-3 py-3">
                        <div className="flex items-center gap-2">
                          <ProgressBar value={d.mastery} tone={d.mastery >= 75 ? "leaf" : d.mastery >= 50 ? "pen" : "rose"} />
                          <span className="w-9 text-right text-xs font-bold tabular-nums">{d.mastery}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-600">{d.avgScore === null ? "—" : `${d.avgScore}%`}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-600">{d.reviewed}/{d.flashcards}</td>
                      <td className="px-6 py-3">
                        <span className={`chip ${STATUS[d.status][1]}`}>{STATUS[d.status][0]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Mistakes */}
      <section className="panel p-6">
        <h2 className="section-title">Review your recent mistakes</h2>
        <p className="mb-5 text-sm text-ink-400">Questions you got wrong, with the right answer. Revisit them before your next quiz.</p>
        {weakQuestions.length === 0 ? (
          <p className="text-sm text-ink-400">No mistakes recorded yet. Complete a quiz to fill this list.</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {weakQuestions.map((q, i) => (
              <li key={i} className="rounded-xl border border-ink-100 p-4">
                <p className="text-xs text-ink-400">{q.documentTitle}, <span className="capitalize">{q.difficulty}</span></p>
                <p className="mt-1 text-sm font-semibold leading-snug">{q.question}</p>
                {q.selectedAnswer && <p className="mt-2 text-xs text-rose-ink line-through">{q.selectedAnswer}</p>}
                <p className="mt-1 text-sm font-semibold text-leaf-700">{q.correctAnswer}</p>
                {q.explanation && (
                  <p className="mt-2 flex gap-1.5 text-xs leading-relaxed text-ink-500">
                    <Lightbulb size={13} className="mt-0.5 shrink-0" />
                    {q.explanation}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default AnalyticsPage;
