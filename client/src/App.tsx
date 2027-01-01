import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import {
  Bell, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Download,
  Flame, Footprints, Heart, Leaf, ListChecks, Lock, Mic, Moon, Music, NotebookPen,
  Eye, EyeOff, Pause, Play, Plus, RotateCcw, Search, Settings as SettingsIcon, Share2, ShieldCheck, Sparkles,
  Sprout, Sun, Sunrise, Sunset, Trash2, TreeDeciduous, Trophy, User, Volume2, X,
} from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();
import {
  BIBLE_BOOKS, DIMENSIONS, MILESTONES, ML_365_START, ML_BIBLE_JSON, ML_DAILY365_REFS,
  ML_SITE, ML_YOUTUBE, MOODS, mlRefLabel, MOOD_VERSES, PRAYER_TEMPLATES,
  READING_PLANS, ROADMAP, STAGES, TASK_TEMPLATES, VERSES, booksCompletedThrough,
  chapterAt, plan365Day, tr,
  type Dimension, type Lang,
} from "./lib";
import lambUrl from "./assets/lamb.webp";

type State = ApiResponse<typeof api, "getState">;
type Day = State["days"][number];
type Prayer = State["prayers"][number];
type Memo = State["memorize"][number];
type Note = State["notes"][number];

interface CustomTask {
  id: string; name: string; desc: string; icon: string; color: string;
  dimension: string; points: number; required: boolean; reminder: string; popup: boolean;
  schedule: "daily" | "weekly" | "monthly" | "once" | "challenge";
  weekdays: number[]; monthDay: number; startDate: string; endDate: string;
  recordType: "check" | "text" | "number" | "minutes" | "count";
  archived: boolean; paused?: boolean; sort: number;
}
interface CustomDone { done: boolean; at: string; value: string; note: string; skipped: boolean; points: number; dimension: string; name: string }
interface Extras { worship?: boolean; memorize?: boolean; intercede?: boolean; kindness?: boolean; rest?: boolean; custom?: Record<string, CustomDone> }
interface Settings {
  mode: "general" | "advanced"; lang: Lang; theme: "dark" | "light";
  font: "std" | "large" | "xlarge"; motion: boolean; contrast: boolean;
  reminders: { morning: string; midday: string; evening: string };
  quiet: { start: string; end: string }; dnd: { start: string; end: string };
  notif: { time: boolean; verse: boolean; review: boolean; care: boolean; share: boolean; system: boolean };
  lowStim: boolean; dailyCap: number;
  planId: string; planStart: string; booksRead: string[];
  challenge: { id: string; start: string } | null;
  links: { worship: string; morningLight: string; night: string; speedRead: string };
  core: { order: string[]; points: Record<string, number>; hidden: string[] };
  customTasks: CustomTask[]; sabbath: boolean; privacy: boolean;
  autoBlurOnLeave: boolean; autoLockOnLeave: boolean; idleLockMins: number;
}
const CORE_IDS = ["morning", "reading", "midday", "evening", "gratitude"];
const DEFAULT_SETTINGS: Settings = {
  mode: "general", lang: "hant", theme: "dark", font: "std", motion: false, contrast: false,
  reminders: { morning: "07:00", midday: "12:30", evening: "21:30" },
  quiet: { start: "23:00", end: "07:00" }, dnd: { start: "23:00", end: "07:00" },
  notif: { time: true, verse: true, review: true, care: true, share: true, system: true },
  lowStim: false, dailyCap: 3,
  planId: "nt30", planStart: "", booksRead: [], challenge: null,
  links: { worship: ML_YOUTUBE, morningLight: ML_SITE, night: "", speedRead: ML_YOUTUBE },
  core: { order: [...CORE_IDS], points: { morning: 20, reading: 30, midday: 15, evening: 20, gratitude: 20 }, hidden: [] },
  customTasks: [], sabbath: false, privacy: false,
  autoBlurOnLeave: true, autoLockOnLeave: false, idleLockMins: 0,
};

function pad(n: number) { return String(n).padStart(2, "0"); }
function dateStr(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function todayStr() { return dateStr(new Date()); }
function parseDate(s: string) { const [y = 1970, m = 1, d = 1] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function addDays(s: string, n: number) { const d = parseDate(s); d.setDate(d.getDate() + n); return dateStr(d); }
function diffDays(a: string, b: string) { return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000); }
function nowTime() { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fmtDate(s: string, lang: Lang) {
  const d = parseDate(s);
  const wk = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()] ?? "";
  return lang === "en" ? s : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（星期${wk}）`;
}
function emptyDay(date: string): Day {
  return {
    date, morningDone: 0, morningAt: "", morningNote: "", readingDone: 0, readingAt: "",
    readingRef: "", soapS: "", soapO: "", soapA: "", soapP: "", journal: "", mood: "", tags: "",
    middayDone: 0, middayAt: "", middayNote: "", eveningDone: 0, eveningAt: "", eveningNote: "",
    gratitude: "", gratitudeCategory: "", gratitudeShared: 0, gratitudeVisibility: "private", extras: "{}",
  };
}
function parseExtras(day: Day): Extras {
  try { return JSON.parse(day.extras || "{}") as Extras; } catch { return {}; }
}
function coreDone(day: Day, id: string): boolean {
  if (id === "morning") return day.morningDone === 1;
  if (id === "reading") return day.readingDone === 1;
  if (id === "midday") return day.middayDone === 1;
  if (id === "evening") return day.eveningDone === 1;
  return day.gratitude.trim().length > 0;
}
function coreCount(day: Day) { return CORE_IDS.filter((id) => coreDone(day, id)).length; }
function dayPoints(day: Day, s: Settings): number {
  let p = 0;
  for (const id of CORE_IDS) if (coreDone(day, id)) p += s.core.points[id] ?? 0;
  if (day.journal.trim() || day.soapO.trim() || day.soapA.trim()) p += 10;
  if (day.gratitudeShared === 1) p += 10;
  const ex = parseExtras(day);
  for (const k of ["worship", "memorize", "intercede", "kindness", "rest"] as const) if (ex[k]) p += 10;
  for (const c of Object.values(ex.custom ?? {})) if (c.done) p += c.points || 0;
  return p;
}
function totalPoints(days: Day[], prayers: Prayer[], s: Settings) {
  return days.reduce((sum, d) => sum + dayPoints(d, s), 0) + prayers.filter((p) => p.status === "answered").length * 50;
}
function levelInfo(points: number) {
  let level = 1; let need = 100; let acc = 0;
  while (points >= acc + need) { acc += need; level += 1; need = 100 + (level - 1) * 50; }
  return { level, into: points - acc, need, pct: Math.min(100, Math.round(((points - acc) / need) * 100)) };
}
function stageFor(level: number) {
  let idx = 0;
  STAGES.forEach((st, i) => { if (level >= st.minLevel) idx = i; });
  return idx;
}
function dimensionCounts(days: Day[]): Record<Dimension, number> {
  const c: Record<Dimension, number> = { 禱告: 0, 讀經: 0, 感恩: 0, 敬拜: 0, 分享: 0 };
  for (const d of days) {
    c.禱告 += d.morningDone + d.middayDone + d.eveningDone;
    c.讀經 += d.readingDone;
    if (d.gratitude.trim()) c.感恩 += 1;
    const ex = parseExtras(d);
    if (ex.worship) c.敬拜 += 1;
    if (ex.rest) c.敬拜 += 1;
    if (ex.memorize) c.讀經 += 1;
    if (ex.intercede) c.禱告 += 1;
    if (ex.kindness) c.分享 += 1;
    if (d.gratitudeShared === 1) c.分享 += 1;
    for (const cust of Object.values(ex.custom ?? {})) {
      if (cust.done && (DIMENSIONS as readonly string[]).includes(cust.dimension)) c[cust.dimension as Dimension] += 1;
    }
  }
  return c;
}
function todayLights(day: Day): Record<Dimension, boolean> {
  const ex = parseExtras(day);
  const custom = Object.values(ex.custom ?? {}).filter((c) => c.done);
  return {
    禱告: day.morningDone + day.middayDone + day.eveningDone > 0 || !!ex.intercede || custom.some((c) => c.dimension === "禱告"),
    讀經: day.readingDone === 1 || !!ex.memorize || custom.some((c) => c.dimension === "讀經"),
    感恩: day.gratitude.trim().length > 0 || custom.some((c) => c.dimension === "感恩"),
    敬拜: !!ex.worship || !!ex.rest || custom.some((c) => c.dimension === "敬拜"),
    分享: day.gratitudeShared === 1 || !!ex.kindness || custom.some((c) => c.dimension === "分享"),
  };
}
function streakInfo(days: Day[]) {
  const active = new Set(days.filter((d) => coreCount(d) > 0).map((d) => d.date));
  let cur = 0; let cursor = todayStr();
  if (!active.has(cursor)) cursor = addDays(cursor, -1);
  while (active.has(cursor)) { cur += 1; cursor = addDays(cursor, -1); }
  let longest = 0; let run = 0; let prev = "";
  for (const d of [...active].sort()) {
    run = prev && diffDays(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run); prev = d;
  }
  return { current: cur, longest, total: active.size };
}
function verseFor(date: string) {
  const start = parseDate(`${parseDate(date).getFullYear()}-01-01`);
  const idx = Math.floor((parseDate(date).getTime() - start.getTime()) / 86400000);
  return VERSES[((idx % VERSES.length) + VERSES.length) % VERSES.length] ?? VERSES[0]!;
}
function taskDue(task: CustomTask, date: string, challenge: Settings["challenge"]): boolean {
  if (task.archived || task.paused) return false;
  if (task.startDate && date < task.startDate) return false;
  if (task.endDate && date > task.endDate) return false;
  const d = parseDate(date);
  if (task.schedule === "daily") return true;
  if (task.schedule === "weekly") return task.weekdays.includes(d.getDay());
  if (task.schedule === "monthly") return d.getDate() === task.monthDay;
  if (task.schedule === "once") return date === task.startDate;
  if (task.schedule === "challenge") return !!challenge && date >= challenge.start;
  return false;
}
function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove(); return ok;
  }
}
const SPEECH_LANG: Record<Lang, string> = { hant: "zh-HK", hans: "zh-CN", en: "en-US" };
function speechSupported() { return "speechSynthesis" in window; }
function recognitionCtor(): (new () => SpeechRec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
interface SpeechRec {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void;
}
function speak(text: string, lang: Lang = "hant", onEnd?: () => void): boolean {
  if (!speechSupported()) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    const want = SPEECH_LANG[lang];
    u.lang = want; u.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang === want)
      ?? voices.find((v) => lang === "hant" && /yue|zh-HK/i.test(v.lang))
      ?? voices.find((v) => v.lang.startsWith(want.slice(0, 2)));
    if (voice) u.voice = voice;
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}
function stopSpeak() { try { window.speechSynthesis.cancel(); } catch { /* unsupported */ } }
const RISK_WORDS = ["自殺", "自残", "自殘", "唔想活", "不想活", "結束生命", "伤害自己", "傷害自己"];
function hasRisk(text: string) { return RISK_WORDS.some((w) => text.includes(w)); }

async function renderShareCard(title: string, body: string, footer: string, tall = false): Promise<string | null> {
  const W = 1080; const H = tall ? 1920 : 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#2a1a08"); grad.addColorStop(0.55, "#7a4a12"); grad.addColorStop(1, "#1a1206");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  try {
    const img = new Image();
    img.src = lambUrl;
    await img.decode();
    const size = tall ? 760 : 640;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, tall ? 480 : 400, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, W / 2 - size / 2, (tall ? 480 : 400) - size / 2, size, size);
    ctx.restore();
    ctx.strokeStyle = "#f5c518"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(W / 2, tall ? 480 : 400, size / 2, 0, Math.PI * 2); ctx.stroke();
  } catch { /* draw without image */ }
  ctx.fillStyle = "#f5c518";
  ctx.font = "700 44px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, W / 2, tall ? 960 : 790);
  ctx.fillStyle = "#fff7e0";
  const maxW = W - 160;
  const wrap = (fontPx: number) => {
    ctx.font = `600 ${fontPx}px 'Noto Serif TC', serif`;
    const out: string[] = [];
    let line = "";
    for (const ch of body) {
      if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
      else line += ch;
    }
    if (line) out.push(line);
    return out;
  };
  // Shrink the font until the whole text fits instead of silently cutting it.
  let fontPx = 52;
  let lines = wrap(fontPx);
  const maxLines = tall ? 10 : 6;
  while (lines.length > maxLines && fontPx > 30) { fontPx -= 4; lines = wrap(fontPx); }
  if (lines.length > maxLines) lines = [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join("").slice(0, 18) + "…"];
  ctx.font = `600 ${fontPx}px 'Noto Serif TC', serif`;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, (tall ? 1060 : 880) + i * (fontPx + 26)));
  ctx.fillStyle = "#e8d5a8";
  ctx.font = "500 40px 'Noto Sans TC', sans-serif";
  ctx.fillText(footer, W / 2, H - 90);
  return canvas.toDataURL("image/png");
}
function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
}
// Minimal image-only PDF (JPEG XObject) so the copybook downloads as a real
// PDF without needing an embedded CJK font.
function canvasToPdfBlob(canvas: HTMLCanvasElement): Blob | null {
  const jpeg = canvas.toDataURL("image/jpeg", 0.92);
  const bin = atob(jpeg.split(",")[1] ?? "");
  const img = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);
  const W = 595; const H = Math.round((W * canvas.height) / canvas.width);
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let pos = 0;
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === "string" ? enc.encode(data) : data;
    parts.push(bytes); pos += bytes.length;
  };
  const obj = (n: number, body: () => void) => { offsets[n] = pos; push(`${n} 0 obj\n`); body(); push("\nendobj\n"); };
  push("%PDF-1.4\n");
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`);
    push(img); push("\nendstream");
  });
  const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(5, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  const xref = pos;
  push("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++) push(`${String(offsets[i] ?? 0).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function Timer({ lang, onFinish, onRunningChange }: { lang: Lang; onFinish?: () => void; onRunningChange?: (running: boolean) => void }) {
  const [mins, setMins] = useState(5);
  const [left, setLeft] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => { onRunningChange?.(running); }, [running, onRunningChange]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((v) => {
      if (v <= 1) { setRunning(false); onFinish?.(); return 0; }
      return v - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [running, onFinish]);
  const shown = left > 0 ? left : mins * 60;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={tr(lang, "timer")}>
      {[1, 3, 5, 10].map((m) => (
        <button key={m} type="button" aria-label={`${m} ${tr(lang, "minutes")}`}
          onClick={() => { setMins(m); setLeft(0); setRunning(false); }}
          className={`rounded-full px-3 py-1 text-sm font-bold ${mins === m ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface2)] text-[var(--dim)]"}`}>
          {m}{tr(lang, "minutes")}
        </button>
      ))}
      <span className="font-serif-tc text-2xl font-black tabular-nums" aria-live="polite">
        {pad(Math.floor(shown / 60))}:{pad(shown % 60)}
      </span>
      <button type="button" aria-label={running ? tr(lang, "pause") : tr(lang, "start")}
        onClick={() => { if (left === 0) setLeft(mins * 60); setRunning(!running); }}
        className="rounded-full bg-[var(--accent)] p-2.5 text-[var(--on-accent)]">
        {running ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <button type="button" aria-label={tr(lang, "reset")}
        onClick={() => { setLeft(0); setRunning(false); }}
        className="rounded-full bg-[var(--surface2)] p-2.5 text-[var(--dim)]">
        <RotateCcw size={18} />
      </button>
      {left === 0 && !running && shown === mins * 60 ? null : null}
    </div>
  );
}

interface Notif { id: string; key: string; kind: string; title: string; body: string; date: string; read: boolean; tab: string }
interface PopupAction { label: string; run: () => void }
interface Popup { key: string; title: string; body: string; actions: PopupAction[] }
interface ConfirmState { title: string; body: string; confirmLabel: string; onConfirm: () => void; extraLabel?: string; onExtra?: () => void }
interface SharePreview { title: string; text?: string; imageUrl?: string; filename?: string; warning?: string; confirmLabel: string; onConfirm: () => void }

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function storePin(pin: string) {
  const salt = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  localStorage.setItem("devotion-pin", `sha256:${salt}:${await hashPin(pin, salt)}`);
}
async function verifyPin(pin: string): Promise<boolean> {
  const stored = localStorage.getItem("devotion-pin") ?? "";
  if (stored.startsWith("sha256:")) {
    const [, salt = "", hash = ""] = stored.split(":");
    return (await hashPin(pin, salt)) === hash;
  }
  // Legacy plain-encoded PIN from the first version: accept once, then re-store hashed.
  if (stored && btoa(pin) === stored) { await storePin(pin); return true; }
  return false;
}

function loadJson<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function saveJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}
// Custom links are per-viewer settings; only ever render http(s) URLs so a
// stored javascript:/data: value can never become a clickable link.
function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}
function inQuiet(now: string, start: string, end: string) {
  if (start === end) return false;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

export function App() {
  const queryClient = useQueryClient();
  const stateQ = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const data = stateQ.data;
  const days = useMemo(() => data?.days ?? [], [data]);
  const prayers = useMemo(() => data?.prayers ?? [], [data]);
  const memos = useMemo(() => data?.memorize ?? [], [data]);
  const notes = useMemo(() => data?.notes ?? [], [data]);
  const sharedGratitude = useMemo(() => data?.sharedGratitude ?? [], [data]);
  const sharedPrayers = useMemo(() => data?.sharedPrayers ?? [], [data]);
  const isOwner = data?.isOwner === true;
  const dayMap = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const settingsSynced = useRef("");
  useEffect(() => {
    if (!data) return;
    if (settingsSynced.current === data.settingsJson) return;
    settingsSynced.current = data.settingsJson;
    try {
      const parsed = JSON.parse(data.settingsJson || "{}") as Partial<Settings>;
      setSettings({ ...DEFAULT_SETTINGS, ...parsed, core: { ...DEFAULT_SETTINGS.core, ...(parsed.core ?? {}) }, notif: { ...DEFAULT_SETTINGS.notif, ...(parsed.notif ?? {}) }, reminders: { ...DEFAULT_SETTINGS.reminders, ...(parsed.reminders ?? {}) }, quiet: { ...DEFAULT_SETTINGS.quiet, ...(parsed.quiet ?? {}) }, dnd: { ...DEFAULT_SETTINGS.dnd, ...(parsed.dnd ?? {}) }, links: { ...DEFAULT_SETTINGS.links, ...(parsed.links ?? {}) } });
    } catch { /* keep defaults */ }
  }, [data]);
  const lang = settings.lang;
  const t = (k: string) => tr(lang, k);
  const advanced = settings.mode === "advanced";

  const [tab, setTab] = useState<"status" | "today" | "tree" | "footprint" | "records">("status");
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [draft, setDraft] = useState<Day>(() => emptyDay(todayStr()));
  const draftDirty = useRef(false);
  const draftDate = useRef(todayStr());
  useEffect(() => {
    if (draftDate.current !== selectedDate) {
      draftDate.current = selectedDate;
      draftDirty.current = false;
      setDraft(dayMap.get(selectedDate) ?? emptyDay(selectedDate));
    } else if (!draftDirty.current) {
      const server = dayMap.get(selectedDate);
      if (server) setDraft(server);
    }
  }, [selectedDate, dayMap]);

  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const toast = (text: string) => {
    const id = Date.now() + Math.random();
    setToasts((v) => [...v.slice(-2), { id, text }]);
    setTimeout(() => setToasts((v) => v.filter((x) => x.id !== id)), 3400);
  };
  const [panel, setPanel] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [notifs, setNotifs] = useState<Notif[]>(() => loadJson("devotion-notifs", []));
  const [locked, setLocked] = useState(() => !!localStorage.getItem("devotion-pin"));
  const [pinInput, setPinInput] = useState("");
  const [hasPin, setHasPin] = useState(() => !!localStorage.getItem("devotion-pin"));
  const [pinFails, setPinFails] = useState(0);
  const [pinCooldownUntil, setPinCooldownUntil] = useState(0);
  const [sessionPrivacy, setSessionPrivacy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRec | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  const [pendingPopup, setPendingPopup] = useState<Popup | null>(null);
  const [sharePreview, setSharePreview] = useState<SharePreview | null>(null);
  const [voiceTestText, setVoiceTestText] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  useEffect(() => {
    document.documentElement.style.fontSize = settings.font === "large" ? "18px" : settings.font === "xlarge" ? "20px" : "16px";
  }, [settings.font]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setPopup(null); setConfirm(null); setPanel(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const effectivePrivacy = settings.privacy || sessionPrivacy;
  const privacyClass = effectivePrivacy ? "privacy-blur" : "";
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const lastActivity = useRef(Date.now());
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      const st = settingsRef.current;
      if (st.autoLockOnLeave && localStorage.getItem("devotion-pin")) setLocked(true);
      else if (st.autoBlurOnLeave) setSessionPrivacy(true);
      stopSpeak(); setSpeaking(false);
    };
    const onActivity = () => { lastActivity.current = Date.now(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    const iv = setInterval(() => {
      const mins = settingsRef.current.idleLockMins;
      if (mins > 0 && localStorage.getItem("devotion-pin")
        && Date.now() - lastActivity.current > mins * 60000) setLocked(true);
    }, 30000);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      clearInterval(iv);
    };
  }, []);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });
  const saveDayM = useMutation({ mutationFn: (d: Day) => api.saveDay(d), onSuccess: invalidate, onError: () => toast("保存失敗，請再試") });
  const saveSettingsM = useMutation({ mutationFn: (json: string) => api.saveSettings({ json }), onSuccess: invalidate });
  const updateSettings = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      settingsSynced.current = JSON.stringify(next);
      saveSettingsM.mutate(JSON.stringify(next));
      return next;
    });
  };
  const saveDraft = (next: Day, msg?: string) => {
    setDraft(next);
    draftDirty.current = false;
    saveDayM.mutate(next, { onSuccess: () => { invalidate(); if (msg) toast(msg); } });
  };
  const editDraft = (patch: Partial<Day>) => {
    draftDirty.current = true;
    setDraft((prev) => ({ ...prev, ...patch }));
  };
  const flushDraft = () => {
    if (draftDirty.current) saveDraft(draft, t("saved"));
  };

  const today = todayStr();
  const todayDay = dayMap.get(today) ?? emptyDay(today);
  const points = totalPoints(days, prayers, settings);
  const lvl = levelInfo(points);
  const stageIdx = stageFor(lvl.level);
  const streak = streakInfo(days);
  const dims = dimensionCounts(days);
  const lights = todayLights(todayDay);
  const verse = verseFor(today);
  // 晨光《每日一節》：出處跟晨光網站 365 節表，經文即時向晨光網站攞（和合本 1919）。
  const dayOfYear = diffDays(`${today.slice(0, 4)}-01-01`, today) + 1;
  const mlRefCode = ML_DAILY365_REFS[(dayOfYear - 1) % 365] ?? "GEN 1:1";
  const mlVerseQ = useQuery({
    queryKey: ["ml-verse", today, mlRefCode],
    staleTime: 6 * 60 * 60 * 1000,
    retry: 1,
    queryFn: async () => {
      const [code = "GEN", cv = "1:1"] = mlRefCode.split(" ");
      const [ch = 1, vs = 1] = cv.split(":").map(Number);
      const res = await fetch(`${ML_BIBLE_JSON}${code}.json`);
      if (!res.ok) throw new Error("ml fetch failed");
      const data = (await res.json()) as { zh?: string; chapters?: string[][] };
      const text = data.chapters?.[ch - 1]?.[vs - 1] ?? "";
      if (!text) throw new Error("ml verse empty");
      return { text, ref: `${data.zh ?? code} ${ch}:${vs}` };
    },
  });
  const mlVerse = mlVerseQ.data ?? null;
  const dailyVerse = mlVerse ?? { text: "", ref: mlRefCode };
  // 晨光《365日讀經之旅》進度（由計劃開始日起計，漏日補做唔扣分）
  const plan365Start = settings.planStart || ML_365_START;
  const plan365DayNum = diffDays(plan365Start, today) + 1;
  const plan365Today = plan365Day(plan365DayNum);
  const plan365DoneDays = days.filter((d) => d.date >= plan365Start && d.date <= today && d.readingDone === 1).length;
  const plan365Missed = Math.max(0, Math.min(plan365DayNum, 365) - plan365DoneDays - (todayDay.readingDone === 1 ? 0 : 1));
  // 晨光《聖經速讀》每日一章，由 2027-01-01 創世記 1 順序讀
  const speedIdx = diffDays(ML_365_START, today);
  const speedChapter = speedIdx >= 0 ? chapterAt(speedIdx % 1189) : null;
  const mlSiteUrl = safeHref(settings.links.morningLight) ?? ML_SITE;
  const speedReadUrl = safeHref(settings.links.speedRead) ?? ML_YOUTUBE;

  const checkMilestones = (before: Day[], after: Day[]) => {
    const b = dimensionCounts(before); const a = dimensionCounts(after);
    for (const dim of DIMENSIONS) {
      for (const m of MILESTONES[dim]) {
        if (b[dim] < m.count && a[dim] >= m.count) {
          pushPopup({
            key: `milestone-${dim}-${m.count}`, title: `🎉 ${dim}系解鎖「${m.name}」`,
            body: `累計 ${m.count} 次，成長樹又亮一格。繼續慢慢行，唔使急。`,
            actions: [{ label: t("tree"), run: () => { setTab("tree"); setPopup(null); } }, { label: t("close"), run: () => setPopup(null) }],
          }, "review");
        }
      }
    }
  };
  const toggleCore = (id: string) => {
    const next = { ...draft };
    const was = coreDone(draft, id);
    const at = nowTime();
    if (id === "morning") { next.morningDone = was ? 0 : 1; next.morningAt = was ? "" : at; }
    if (id === "reading") { next.readingDone = was ? 0 : 1; next.readingAt = was ? "" : at; }
    if (id === "midday") { next.middayDone = was ? 0 : 1; next.middayAt = was ? "" : at; }
    if (id === "evening") { next.eveningDone = was ? 0 : 1; next.eveningAt = was ? "" : at; }
    if (id === "gratitude") return;
    const before = days;
    saveDraft(next);
    if (!was) {
      toast(`+${settings.core.points[id] ?? 0} ${t("points")}`);
      const after = [...days.filter((d) => d.date !== next.date), next];
      checkMilestones(before, after);
      if (coreCount(next) === 5) celebrate(next.date);
    }
  };
  const celebrate = (date: string) => {
    const meta = loadJson<Record<string, string>>("devotion-meta", {});
    if (meta[`celebrated-${date}`]) return;
    meta[`celebrated-${date}`] = "1"; saveJson("devotion-meta", meta);
    pushPopup({
      key: `celebrate-${date}`, title: `🌟 ${t("celebrate")}`,
      body: "早禱、讀經、午禱、晚禱、感恩——今日五方面全亮。將感恩分享去群組，祝福埋其他人啦。",
      actions: [
        { label: t("copyShare"), run: () => { void doCopyGratitude(draft); setPopup(null); } },
        { label: t("close"), run: () => setPopup(null) },
      ],
    }, "care");
  };
  const gratitudeShareText = (day: Day) =>
    `【今日感恩 ${day.date}】\n${day.gratitude.trim()}\n${mlVerse ? `「${mlVerse.text}」（${mlVerse.ref}，和合本 1919）\n` : ""}感恩有主同行 🙏`;
  const doCopyGratitude = (day: Day) => {
    if (!day.gratitude.trim()) { toast("先寫低感恩事項"); return; }
    setSharePreview({
      title: "分享前預覽・感恩事項",
      text: gratitudeShareText(day),
      warning: day.gratitudeVisibility === "shareable"
        ? "呢段文字會複製去剪貼簿，由你貼去群組。札記同私人記錄唔會包括在內。"
        : "呢件感恩而家標記為「私人」。複製去群組前，請確認內容適合公開分享；札記唔會包括在內。",
      confirmLabel: "確認複製",
      onConfirm: async () => {
        const ok = await copyText(gratitudeShareText(day));
        if (ok) {
          toast(t("copied"));
          if (day.gratitudeShared !== 1) saveDraft({ ...day, gratitudeShared: 1 });
        } else toast("複製失敗，請手動選取文字");
      },
    });
  };
  const openShareCardPreview = async (title: string, body: string, footer: string, filename: string, tall = false) => {
    const url = await renderShareCard(title, body, footer, tall);
    if (!url) { toast("分享卡生成失敗，請再試"); return; }
    setSharePreview({
      title: "分享前預覽・圖片卡", imageUrl: url, filename,
      warning: "確認圖片內容冇私人資料，先下載分享。",
      confirmLabel: "確認下載 PNG",
      onConfirm: () => { downloadDataUrl(url, filename); toast("分享卡已下載"); },
    });
  };
  const speakNow = (text: string) => {
    if (speaking) { stopSpeak(); setSpeaking(false); return; }
    const ok = speak(text, lang, () => setSpeaking(false));
    if (ok) setSpeaking(true);
    else toast("呢部裝置唔支援朗讀，請改用閱讀");
  };

  // ---- notification engine ----
  const pushNotif = (n: Omit<Notif, "id" | "read">) => {
    setNotifs((prev) => {
      if (prev.some((x) => x.key === n.key && x.date === n.date)) return prev;
      const next = [{ ...n, id: `${n.key}-${n.date}-${Date.now()}`, read: false }, ...prev].slice(0, 100);
      saveJson("devotion-notifs", next);
      return next;
    });
  };
  const popupBusy = () =>
    timerActive || !!panel || !!confirm || !!sharePreview
    || ["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement?.tagName ?? "");
  const pushPopup = (p: Popup, kind: string) => {
    pushNotif({ key: p.key, kind, title: p.title, body: p.body, date: today, tab: "today" });
    if (settings.lowStim) return;
    // Writing a journal or praying with the timer: defer, never cover the text.
    if (popupBusy() || popup) setPendingPopup(p);
    else setPopup(p);
  };
  useEffect(() => {
    if (!pendingPopup || settings.lowStim) return;
    const iv = setInterval(() => {
      if (!popupBusy() && !popup) { setPopup(pendingPopup); setPendingPopup(null); }
    }, 4000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPopup, popup, panel, confirm, sharePreview, timerActive, settings.lowStim]);
  const evaluated = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!data || locked) return;
    const run = () => {
      const meta = loadJson<Record<string, string>>("devotion-meta", {});
      const now = nowTime();
      const quiet = inQuiet(now, settings.quiet.start, settings.quiet.end) || inQuiet(now, settings.dnd.start, settings.dnd.end);
      const candidates: Popup[] = [];
      const addCandidate = (p: Popup, kind: string, enabled: boolean): boolean => {
        if (!enabled) return false;
        if (meta[`dismissed-${p.key}`] === today) return false;
        const snoozeUntil = Number(meta[`snooze-${p.key}`] ?? 0);
        if (snoozeUntil > Date.now()) return false;
        if (evaluated.current.has(p.key)) return false;
        evaluated.current.add(p.key);
        pushNotif({ key: p.key, kind, title: p.title, body: p.body, date: today, tab: "today" });
        candidates.push(p);
        return true;
      };
      const dueMemos = memos.filter((m) => m.dueDate && m.dueDate <= today);
      if (meta["verseShown"] !== today && mlVerseQ.isFetched) {
        const added = addCandidate({
          key: `verse-${today}`, title: `📖 晨光《每日一節》`,
          body: mlVerse
            ? `「${mlVerse.text}」（${mlVerse.ref}，和合本 1919）${dueMemos.length ? `\n另外有 ${dueMemos.length} 張金句到期重溫。` : ""}`
            : `今日出處 ${mlRefLabel(mlRefCode)}，經文暫時攞唔到，請去晨光網站睇今日一節。`,
          actions: [
            { label: "讀經寫札記", run: () => { setTab("today"); setOpenCard("reading"); setPopup(null); } },
            ...(mlVerse ? [{ label: t("addToMemorize"), run: () => { void addMemo(mlVerse.ref, mlVerse.text); setPopup(null); } }] : []),
            { label: t("close"), run: () => setPopup(null) },
          ],
        }, "verse", settings.notif.verse && !quiet);
        if (added) meta["verseShown"] = today;
      }
      if (!settings.sabbath && settings.notif.time && !quiet) {
        const checks: [string, string, string, string][] = [
          ["morning", settings.reminders.morning, "早晨，預備好用幾分鐘親近神未？", t("morning")],
          ["midday", settings.reminders.midday, "午間停一停，將下半日交託俾神。", t("midday")],
          ["evening", settings.reminders.evening, "夜晚啦，用省察回顧今日，感恩神嘅看顧。", t("evening")],
        ];
        for (const [id, time, body, label] of checks) {
          if (now >= time && !coreDone(todayDay, id)) {
            addCandidate({
              key: `remind-${id}-${today}`, title: `⏰ ${label}`, body,
              actions: [
                { label: t("startNow"), run: () => { setTab("today"); setSelectedDate(today); setPopup(null); } },
                { label: t("snooze10"), run: () => { snooze(`remind-${id}-${today}`, 10); setPopup(null); } },
                { label: t("notToday"), run: () => { dismissToday(`remind-${id}-${today}`); setPopup(null); } },
              ],
            }, "time", true);
          }
        }
        for (const task of settings.customTasks) {
          if (task.popup && task.reminder && now >= task.reminder && taskDue(task, today, settings.challenge)) {
            const done = parseExtras(todayDay).custom?.[task.id]?.done;
            if (!done) addCandidate({
              key: `custom-${task.id}-${today}`, title: `⏰ ${task.name}`, body: task.desc || "自訂任務提醒",
              actions: [
                { label: t("startNow"), run: () => { setTab("today"); setPopup(null); } },
                { label: t("snooze10"), run: () => { snooze(`custom-${task.id}-${today}`, 10); setPopup(null); } },
                { label: t("notToday"), run: () => { dismissToday(`custom-${task.id}-${today}`); setPopup(null); } },
              ],
            }, "time", true);
          }
        }
      }
      const dow = parseDate(today).getDay();
      if (dow === 0 && meta["weeklyReview"] !== today) {
        addCandidate({
          key: `weekly-${today}`, title: `🌿 ${t("weeklyReview")}`,
          body: "星期日啦，回顧本週靈修同感恩，生成分享包祝福小組。",
          actions: [
            { label: t("weeklyReview"), run: () => { setTab("footprint"); setPopup(null); } },
            { label: t("later"), run: () => setPopup(null) },
          ],
        }, "review", settings.notif.review && !quiet);
        if (candidates.some((c) => c.key.startsWith("weekly-"))) meta["weeklyReview"] = today;
      }
      const lastOpen = meta["lastOpen"] ?? "";
      if (lastOpen && diffDays(lastOpen, today) >= 3 && meta["welcomeBack"] !== today) {
        addCandidate({
          key: `welcome-${today}`, title: "🌅 歡迎回來", body: t("welcomeBack"),
          actions: [{ label: t("verseToday"), run: () => { setTab("status"); setPopup(null); } }, { label: t("close"), run: () => setPopup(null) }],
        }, "care", settings.notif.care && !quiet);
        if (candidates.some((c) => c.key.startsWith("welcome-"))) meta["welcomeBack"] = today;
      }
      const stale = prayers.find((p) => p.status === "active" && p.createdDate && diffDays(p.lastPrayedDate || p.createdDate, today) > 7);
      if (stale && meta[`stale-${stale.id}`] !== today) {
        addCandidate({
          key: `stale-${stale.id}-${today}`, title: "🙏 代禱跟進",
          body: `「${stale.title}」有新進展想記錄嗎？`,
          actions: [
            { label: t("answered"), run: () => { setTab("today"); setPopup(null); } },
            { label: "繼續代禱", run: () => { void markPrayed(stale); setPopup(null); } },
            { label: t("later"), run: () => setPopup(null) },
          ],
        }, "care", settings.notif.care && !quiet);
        if (candidates.some((c) => c.key.startsWith("stale-"))) meta[`stale-${stale.id}`] = today;
      }
      if (todayDay.gratitude.trim() && todayDay.gratitudeShared !== 1 && now >= "19:00" && meta["shareRemind"] !== today) {
        addCandidate({
          key: `share-${today}`, title: "💛 感恩分享",
          body: "感恩寫好喇，要分享去群組嗎？（只會複製文字，唔會自動發送）",
          actions: [
            { label: t("copyShare"), run: () => { void doCopyGratitude(todayDay); setPopup(null); } },
            { label: t("notToday"), run: () => setPopup(null) },
          ],
        }, "share", settings.notif.share && !quiet);
        if (candidates.some((c) => c.key.startsWith("share-"))) meta["shareRemind"] = today;
      }
      if (!meta["installHint"]) {
        addCandidate({
          key: "install-hint", title: "📱 加入主畫面",
          body: "將呢個 App 加入手機主畫面，每朝一撳就開到靈修。喺瀏覽器選單揀「加入主畫面」就得。",
          actions: [{ label: "知道啦", run: () => setPopup(null) }],
        }, "system", settings.notif.system && !quiet);
        if (candidates.some((c) => c.key === "install-hint")) meta["installHint"] = "1";
      }
      meta["lastOpen"] = today;
      saveJson("devotion-meta", meta);
      const countKey = `popupCount-${today}`;
      const used = Number(meta[countKey] ?? 0);
      if (candidates.length && !settings.lowStim && used < settings.dailyCap) {
        const toShow: Popup = candidates.length === 1 ? candidates[0]! : {
          key: `summary-${today}`, title: `🔔 今日有 ${candidates.length} 件事`,
          body: candidates.map((c) => c.title).join("\n"),
          actions: [
            { label: t("notifications"), run: () => { setPanel("notifs"); setPopup(null); } },
            { label: t("close"), run: () => setPopup(null) },
          ],
        };
        // Busy writing/praying: defer to the pending queue instead of covering
        // the text; the daily cap is only consumed when it actually shows.
        if (popupBusy() || popup) setPendingPopup(toShow);
        else {
          setPopup(toShow);
          meta[countKey] = String(used + 1);
          saveJson("devotion-meta", meta);
        }
      }
    };
    run();
    const iv = setInterval(run, 60000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, locked, settings, mlVerseQ.isFetched, mlVerse]);
  const snooze = (key: string, mins: number) => {
    const meta = loadJson<Record<string, string>>("devotion-meta", {});
    meta[`snooze-${key}`] = String(Date.now() + mins * 60000);
    saveJson("devotion-meta", meta);
    evaluated.current.delete(key);
    toast(`${mins} 分鐘後再提`);
  };
  const dismissToday = (key: string) => {
    const meta = loadJson<Record<string, string>>("devotion-meta", {});
    meta[`dismissed-${key}`] = today;
    saveJson("devotion-meta", meta);
  };

  const addMemo = async (ref: string, text: string) => {
    if (memos.some((m) => m.ref === ref && m.text === text)) { toast("呢節已經喺背誦清單"); return; }
    await api.addMemorize({ ref, text, dueDate: addDays(today, 1), createdDate: today });
    invalidate(); toast("已加入背誦清單");
  };
  const markPrayed = async (p: Prayer) => {
    const mine = prayers.some((x) => x.id === p.id);
    if (mine && p.lastPrayedDate === today) { toast("今日已經代禱，唔重複計"); return; }
    const res = await api.updatePrayer({ ...p, lastPrayedDate: today, prayCount: p.prayCount + 1 });
    invalidate();
    toast(res.counted ? `已為「${p.title}」代禱` : "今日已經代禱，唔重複計");
  };

  const [openCard, setOpenCard] = useState<string>("morning");
  const [newPrayer, setNewPrayer] = useState({ title: "", category: "自己", visibility: "private" as "private" | "shareable" });
  const [answering, setAnswering] = useState<{ id: number; testimony: string } | null>(null);
  const card = "rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4";
  const inputCls = "w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]";
  const btnGold = "rounded-full bg-[var(--accent)] px-4 py-2 font-bold text-[var(--on-accent)]";
  const btnGhost = "rounded-full bg-[var(--surface2)] px-4 py-2 font-bold text-[var(--text)] border border-[var(--border)]";
  const chip = (active: boolean) => `rounded-full px-3 py-1.5 text-sm font-bold ${active ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface2)] text-[var(--dim)] border border-[var(--border)]"}`;

  const startVoice = (onText: (text: string) => void) => {
    if (listening) { recognitionRef.current?.stop(); return; }
    const Rec = recognitionCtor();
    if (!Rec) { toast("呢個瀏覽器唔支援語音輸入（iPhone Safari 多數唔支援），請改用打字"); return; }
    const rec = new Rec();
    rec.lang = SPEECH_LANG[lang]; rec.interimResults = false; rec.continuous = false;
    rec.onresult = (e) => { const text = e.results[0]?.[0]?.transcript ?? ""; if (text) onText(text); };
    rec.onerror = (e) => {
      setListening(false);
      toast(e.error === "not-allowed" ? "未授權用咪，請喺瀏覽器設定允許，或者改用打字"
        : e.error === "no-speech" ? "聽唔到聲音，再試一次或者改用打字"
        : "語音輸入失敗，請改用打字");
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try { rec.start(); setListening(true); toast("請講嘢…再撳一次停止（裝置語音辨識）"); }
    catch { toast("語音輸入啟動失敗，請改用打字"); }
  };

  const coreMeta: Record<string, { icon: ReactNode; guide: string; noteField: "morningNote" | "middayNote" | "eveningNote" | null; placeholder: string }> = {
    morning: { icon: <Sunrise size={22} />, guide: "ACTS 引導：敬拜（Adoration）→ 認罪（Confession）→ 感恩（Thanksgiving）→ 祈求（Supplication）。將今日交託俾神。", noteField: "morningNote", placeholder: "早禱筆記：今日交託咩俾神？" },
    reading: { icon: <BookOpen size={22} />, guide: "SOAP：經文（Scripture）→ 觀察（Observation）→ 應用（Application）→ 禱告（Prayer）。", noteField: null, placeholder: "" },
    midday: { icon: <Sun size={22} />, guide: "午間短暫停頓：深呼吸，記起神同在，將下半日嘅人同事交託俾祂。", noteField: "middayNote", placeholder: "午禱筆記：一句交託說話" },
    evening: { icon: <Moon size={22} />, guide: "晚禱省察（Examen）：①今日邊度感受到神同在？②邊度做得唔好要認罪？③為邊啲事感恩？④明日交託俾神。", noteField: "eveningNote", placeholder: "晚禱省察筆記" },
    gratitude: { icon: <Heart size={22} />, guide: "寫下今日 1 個感恩事項，複製分享文字貼去群組，祝福其他人。", noteField: null, placeholder: "今日感恩：……" },
  };
  const plan = READING_PLANS.find((p) => p.id === settings.planId) ?? READING_PLANS[0]!;
  const planDayIdx = settings.planStart ? Math.max(0, diffDays(settings.planStart, selectedDate)) : 0;
  const planPassage = plan.passages.length ? plan.passages[planDayIdx % plan.passages.length] : "";

  const renderCoreCard = (id: string) => {
    const meta = coreMeta[id]!;
    const done = coreDone(draft, id);
    const open = openCard === id;
    const at = id === "morning" ? draft.morningAt : id === "reading" ? draft.readingAt : id === "midday" ? draft.middayAt : id === "evening" ? draft.eveningAt : "";
    return (
      <section key={id} className={`${card} ${done ? "border-[var(--accent)]" : ""}`} aria-label={t(id)}>
        <div className="flex items-center gap-3">
          {id !== "gratitude" ? (
            <button type="button" aria-label={`${t(id)} ${done ? "已完成，撳取消" : "標記完成"}`} aria-pressed={done}
              onClick={() => toggleCore(id)}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${done ? "bg-[var(--accent)] text-[var(--on-accent)] glow-pulse" : "border-2 border-[var(--border)] text-[var(--dim)]"}`}>
              {done ? <Check size={26} strokeWidth={3} /> : meta.icon}
            </button>
          ) : (
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${done ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border-2 border-[var(--border)] text-[var(--dim)]"}`}>{meta.icon}</div>
          )}
          <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={open}
            aria-label={`${t(id)} 詳情`} onClick={() => setOpenCard(open ? "" : id)}>
            <span className="block text-lg font-black">{t(id)}</span>
            <span className="block text-sm text-[var(--dim)]">
              {done ? `✓ ${at ? `${at} 完成` : "已完成"}` : meta.guide.slice(0, 26) + "…"}
            </span>
          </button>
          <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-black ${done ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface2)] text-[var(--accent)]"}`}>
            +{settings.core.points[id] ?? 0}
          </span>
        </div>
        {open && (
          <div className="mt-3 space-y-3">
            <p className="text-sm leading-relaxed text-[var(--dim)]">{meta.guide}</p>
            {id === "reading" && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <select aria-label="讀經計劃" className={inputCls + " w-auto"} value={settings.planId}
                    onChange={(e) => updateSettings({ planId: e.target.value, planStart: settings.planStart || today })}>
                    {READING_PLANS.map((p) => <option key={p.id} value={p.id}>{lang === "hant" ? p.name[0] : lang === "hans" ? p.name[1] : p.name[2]}</option>)}
                  </select>
                  {planPassage && (
                    <button type="button" className={btnGhost} aria-label={`用計劃經文 ${planPassage}`}
                      onClick={() => editDraft({ readingRef: planPassage })}>
                      今日計劃：{planPassage}
                    </button>
                  )}
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                  <p className="font-black text-[var(--accent)]">🌅 晨光《365日讀經之旅》・第 {Math.min(Math.max(plan365DayNum, 1), 365)} / 365 日</p>
                  {plan365Today ? (
                    <>
                      <p className="mt-1">今日讀：<strong>{plan365Today.label}</strong>（{plan365Today.count} 章）・已完成 {plan365DoneDays} 日{plan365Missed > 0 ? `・欠讀 ${plan365Missed} 日，補做唔扣分` : ""}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className={btnGold} aria-label="完成今日365讀經"
                          onClick={() => {
                            const books = [...new Set([...settings.booksRead, ...booksCompletedThrough(plan365DayNum)])];
                            updateSettings({ booksRead: books });
                            saveDraft({ ...draft, readingRef: plan365Today.label, readingDone: 1, readingAt: nowTime() }, "365 讀經已打卡，66 卷地圖已同步");
                          }}>完成今日 365 讀經 ✓</button>
                        <a className={btnGhost} href={mlSiteUrl} target="_blank" rel="noreferrer" aria-label="去晨光網站365日讀經">晨光網站</a>
                      </div>
                    </>
                  ) : <p className="mt-1 text-[var(--dim)]">{plan365DayNum < 1 ? `旅程 ${plan365Start} 開始` : "365 日旅程已完成，恭喜！可喺設定重設開始日再讀一次。"}</p>}
                  <p className="mt-2 text-sm text-[var(--dim)]">每日 06:00 晨光播出；逐日章節按 1,189 章平均分 365 日計算，實際播出以晨光為準。</p>
                  {speedChapter && (
                    <p className="mt-2">🎧 晨光《聖經速讀》今日一章：<strong>{speedChapter.book} {speedChapter.chapter}</strong>
                      <a className="ml-2 font-bold text-[var(--accent)] underline" href={speedReadUrl} target="_blank" rel="noreferrer" aria-label="去晨光聖經速讀影片">去晨光頻道睇影片 ↗</a>
                      <span className="block text-sm text-[var(--dim)]">每日 07:00 廣東話朗讀一章；睇完返嚟寫札記。連結去晨光 YouTube 頻道，唔嵌入影片。</span>
                    </p>
                  )}
                </div>
                <input {...FIELDS.saveDay.readingRef} aria-label="經文範圍" className={inputCls} placeholder="經文範圍，例如：約翰福音 15:1-11"
                  value={draft.readingRef} onChange={(e) => editDraft({ readingRef: e.target.value })} onBlur={flushDraft} />
                {([
                  ["soapS", "S 經文：邊句最觸動你？抄低或寫出處"],
                  ["soapO", "O 觀察：經文講咩？神係點樣嘅神？"],
                  ["soapA", "A 應用：今日點樣活出嚟？"],
                  ["soapP", "P 禱告：用經文向神禱告"],
                ] as const).map(([field, label]) => (
                  <label key={field} className="block">
                    <span className="mb-1 block text-sm font-bold text-[var(--accent)]">{label}</span>
                    <textarea aria-label={label} className={inputCls} rows={2} value={draft[field]}
                      onChange={(e) => editDraft({ [field]: e.target.value })} onBlur={flushDraft} />
                  </label>
                ))}
                <label className="block">
                  <span className="mb-1 block text-sm font-bold">{t("journal")}（自由寫）</span>
                  <textarea {...FIELDS.saveDay.journal} aria-label="靈修札記" className={`${inputCls} ${privacyClass}`} rows={3}
                    placeholder="今日靈修札記……" value={draft.journal}
                    onChange={(e) => editDraft({ journal: e.target.value })} onBlur={flushDraft} />
                </label>
                {hasRisk(draft.journal + draft.soapA) && <p role="alert" className="rounded-xl bg-[var(--surface2)] p-3 text-sm font-bold text-[var(--coral)]">{t("helpPrompt")}</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={btnGhost} aria-label={t("voiceInput")}
                    onClick={() => startVoice((text) => { const next = { ...draft, journal: draft.journal + text }; saveDraft(next, t("saved")); })}>
                    <Mic size={16} className="mr-1 inline" />{listening ? "聆聽中…撳停" : t("voiceInput")}
                  </button>
                  <input {...FIELDS.saveDay.tags} aria-label="標籤" className={inputCls + " w-44"} placeholder="標籤（逗號分隔）"
                    value={draft.tags} onChange={(e) => editDraft({ tags: e.target.value })} onBlur={flushDraft} />
                </div>
              </>
            )}
            {meta.noteField && (
              <>
                <textarea aria-label={`${t(id)}筆記`} className={`${inputCls} ${privacyClass}`} rows={3}
                  placeholder={meta.placeholder} value={draft[meta.noteField]}
                  onChange={(e) => editDraft({ [meta.noteField!]: e.target.value })} onBlur={flushDraft} />
                {advanced && (
                  <div className="flex flex-wrap gap-2">
                    {PRAYER_TEMPLATES.slice(0, 4).map((tpl) => (
                      <button key={tpl.id} type="button" className={chip(false)} aria-label={`套用${tpl.name}範本`}
                        onClick={() => { const f = meta.noteField!; saveDraft({ ...draft, [f]: (draft[f] ? draft[f] + "\n" : "") + tpl.body }, "已套用範本"); }}>
                        {tpl.name}範本
                      </button>
                    ))}
                    <button type="button" className={chip(false)} aria-label="打開禱告範本庫" onClick={() => setPanel("templates")}>{t("templates")}</button>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={btnGhost} aria-label={`${t(id)}${t("voiceInput")}`}
                    onClick={() => { const f = meta.noteField!; startVoice((text) => saveDraft({ ...draft, [f]: draft[f] + text }, t("saved"))); }}>
                    <Mic size={16} className="mr-1 inline" />{listening ? "聆聽中…撳停" : t("voiceInput")}
                  </button>
                </div>
                <Timer lang={lang} onRunningChange={setTimerActive} onFinish={() => toast("安靜時間完成，願你心裏平安 🕊️")} />
              </>
            )}
            {id === "gratitude" && (
              <>
                <textarea {...FIELDS.saveDay.gratitude} aria-label="感恩事項" className={`${inputCls} ${privacyClass}`} rows={3} placeholder={meta.placeholder}
                  value={draft.gratitude} onChange={(e) => editDraft({ gratitude: e.target.value })} onBlur={flushDraft} />
                <div className="flex flex-wrap items-center gap-2">
                  <select aria-label="感恩分類" className={inputCls + " w-auto"} value={draft.gratitudeCategory}
                    onChange={(e) => saveDraft({ ...draft, gratitudeCategory: e.target.value })}>
                    <option value="">分類</option>
                    {["家人", "健康", "工作", "教會", "朋友", "供應", "平安", "其他"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <button type="button" className={chip(draft.gratitudeVisibility === "shareable")} aria-pressed={draft.gratitudeVisibility === "shareable"}
                    aria-label="感恩可分享標記"
                    onClick={() => {
                      if (draft.gratitudeVisibility === "shareable") saveDraft({ ...draft, gratitudeVisibility: "private" });
                      else setConfirm({
                        title: "標記為可分享？",
                        body: "已登入嘅群組成員會睇到呢件感恩同分類（刪減版）。札記、禱告筆記、心情永遠唔會分享。隨時可以改返私人。",
                        confirmLabel: "標記可分享",
                        onConfirm: () => saveDraft({ ...draft, gratitudeVisibility: "shareable" }),
                      });
                    }}>
                    {draft.gratitudeVisibility === "shareable" ? "可分享 ✓" : "私人"}
                  </button>
                  <button type="button" className={btnGold} aria-label={t("copyShare")} onClick={() => { flushDraft(); void doCopyGratitude(draft); if (coreCount(draft) === 5) celebrate(draft.date); }}>
                    <Copy size={16} className="mr-1 inline" />{t("copyShare")}
                  </button>
                  <button type="button" className={btnGhost} aria-label="感恩分享卡 PNG"
                    onClick={() => void openShareCardPreview("今日感恩", draft.gratitude || "感恩有主同行", `${draft.date}・晨光附屬《個人靈修》`, `感恩卡-${draft.date}.png`)}>
                    <Share2 size={16} className="mr-1 inline" />{t("shareCard")}
                  </button>
                  <button type="button" className={btnGhost} aria-label={t("voiceInput")}
                    onClick={() => startVoice((text) => saveDraft({ ...draft, gratitude: draft.gratitude + text }, t("saved")))}>
                    <Mic size={16} className="mr-1 inline" />{listening ? "聆聽中…撳停" : t("voiceInput")}
                  </button>
                </div>
                {draft.gratitudeShared === 1 && <p className="text-sm font-bold text-[var(--accent)]">✓ 已複製分享（+10 {t("points")}）</p>}
              </>
            )}
          </div>
        )}
      </section>
    );
  };

  const renderStatus = () => (
    <div className="space-y-4">
      <section className={card} aria-label="晨光每日一節">
        <p className="mb-1 text-sm font-black text-[var(--accent)]">📖 晨光《每日一節》・{fmtDate(today, lang)}</p>
        {mlVerseQ.isPending ? (
          <p className="text-[var(--dim)]">向晨光網站攞今日經文中…</p>
        ) : mlVerse ? (
          <>
            <p className="font-serif-tc text-xl font-bold leading-relaxed">「{mlVerse.text}」</p>
            <p className="mt-1 font-bold text-[var(--dim)]">{mlVerse.ref}（和合本 1919，公有領域；出處跟晨光網站每日金句 365 節）</p>
            <p className="mt-2 text-[var(--dim)]">反思：{verse.reflect}</p>
          </>
        ) : (
          <>
            <p className="font-bold">今日出處：{mlRefLabel(mlRefCode)}</p>
            <p className="mt-1 text-[var(--dim)]">經文暫時攞唔到（可能離線或晨光網站更新中），唔用舊經文扮今日。請去晨光網站睇今日一節，或者稍後再試。</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a className={btnGold} href={mlSiteUrl} target="_blank" rel="noreferrer" aria-label="去晨光網站睇每日一節">去晨光網站睇今日一節 ↗</a>
              <button type="button" className={btnGhost} aria-label="重新攞今日經文" onClick={() => mlVerseQ.refetch()}>重新攞</button>
            </div>
          </>
        )}
        {mlVerse && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnGold} aria-label="用今日經文讀經寫札記"
              onClick={() => { setSelectedDate(today); setOpenCard("reading"); setTab("today"); editDraft({ readingRef: mlVerse.ref }); }}>
              讀經寫札記
            </button>
            <button type="button" className={btnGhost} aria-label={speaking ? "停止朗讀" : t("readAloud")} onClick={() => speakNow(`${mlVerse.text}。${mlVerse.ref}`)}>
              <Volume2 size={16} className="mr-1 inline" />{speaking ? "停止朗讀" : t("readAloud")}
            </button>
            <button type="button" className={btnGhost} aria-label={t("addToMemorize")} onClick={() => void addMemo(mlVerse.ref, mlVerse.text)}>{t("addToMemorize")}</button>
            <button type="button" className={btnGhost} aria-label="經文分享卡 PNG"
              onClick={() => void openShareCardPreview("晨光《每日一節》", mlVerse.text, `${mlVerse.ref}・${today}`, `經文卡-${today}.png`)}>
              <Share2 size={16} className="mr-1 inline" />{t("shareCard")}
            </button>
            <button type="button" className={btnGhost} aria-label={t("copyText")}
              onClick={() => setSharePreview({ title: "分享前預覽・經文", text: `「${mlVerse.text}」（${mlVerse.ref}，和合本 1919）`, confirmLabel: "確認複製", onConfirm: () => void copyText(`「${mlVerse.text}」（${mlVerse.ref}，和合本 1919）`).then((ok) => toast(ok ? t("copied") : "複製失敗")) })}>
              <Copy size={16} className="mr-1 inline" />{t("copyText")}
            </button>
            <a className={btnGhost} href={mlSiteUrl} target="_blank" rel="noreferrer" aria-label="晨光網站">晨光網站 ↗</a>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]" aria-label="靈命狀態">
        <div className="relative">
          <img src={lambUrl} alt="晨光小羊坐喺攤開嘅聖經旁邊，暖金日出光" className="h-[26vh] max-h-52 min-h-36 w-full object-cover object-[50%_72%]" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 pt-16 text-white">
            <p className="text-sm font-bold text-amber-200">🌅 晨光傳播附屬產品</p>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-amber-100/90">生命季節・第 {stageIdx + 1} / {STAGES.length} 階</p>
                <h2 className="font-serif-tc text-3xl font-black">{STAGES[stageIdx]?.name}</h2>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold tracking-widest text-amber-200">LEVEL</p>
                <p className="font-serif-tc text-4xl font-black text-[var(--accent)]">{lvl.level}</p>
              </div>
            </div>
          </div>
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 font-bold text-white">
            <Flame size={16} className="text-[var(--accent)]" />{streak.current} {t("days")}{t("streak")}
          </span>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex items-baseline justify-between">
            <p className="font-black">{t("points")} {lvl.into} / {lvl.need}</p>
            <p className="text-sm text-[var(--dim)]">總點數 {points}・{t("totalDays")} {streak.total} {t("days")}</p>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar" aria-valuenow={lvl.pct} aria-valuemin={0} aria-valuemax={100} aria-label="等級進度">
            <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${lvl.pct}%` }} />
          </div>
          <p className="text-sm text-[var(--dim)]">
            {STAGES[stageIdx + 1]
              ? `${t("nextTitle")}：Lv.${STAGES[stageIdx + 1]!.minLevel}「${STAGES[stageIdx + 1]!.name}」——${STAGES[stageIdx + 1]!.desc}`
              : "已到最高階段，繼續榮神益人。"}
            點數只累積、永不扣分；漏做一日唔會清零。
          </p>
          <div>
            <p className="mb-2 flex items-center gap-1 font-black"><Sparkles size={18} className="text-[var(--accent)]" />{t("todayLights")}
              <span className="ml-auto text-sm text-[var(--dim)]">{DIMENSIONS.filter((d) => lights[d]).length} / 5 全亮</span></p>
            <div className="grid grid-cols-5 gap-2">
              {DIMENSIONS.map((d) => {
                const target = d === "禱告" ? "morning" : d === "讀經" ? "reading" : "gratitude";
                return (
                  <button key={d} type="button" aria-label={`去${d}任務`}
                    onClick={() => { setSelectedDate(today); setOpenCard(target); setTab("today"); }}
                    className={`rounded-2xl border p-2 text-center ${lights[d] ? "border-[var(--accent)] bg-[var(--surface2)]" : "border-[var(--border)] opacity-70"}`}>
                    <span className={`mx-auto mb-1 block h-3 w-3 rounded-full ${lights[d] ? "bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" : "bg-[var(--border)]"}`} />
                    <span className="text-sm font-black">{d}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button type="button" className={btnGold + " w-full py-3 text-lg"} aria-label="去今日任務"
            onClick={() => { setSelectedDate(today); setTab("today"); }}>
            今日任務 {coreCount(todayDay)}/5・繼續靈修
          </button>
        </div>
      </section>

      <section className={card} aria-label="晨光生態">
        <h3 className="mb-2 text-lg font-black">🌅 晨光生態（本 App 係晨光附屬產品）</h3>
        <div className="space-y-2">
          <p>📚 <strong>《365日讀經之旅》</strong>每日 06:00{plan365Today ? `・第 ${Math.min(Math.max(plan365DayNum, 1), 365)} 日讀 ${plan365Today.label}` : ""}・已完成 {plan365DoneDays} 日
            <button type="button" className="ml-2 font-bold text-[var(--accent)] underline" aria-label="去365讀經打卡"
              onClick={() => { setSelectedDate(today); setOpenCard("reading"); setTab("today"); }}>去打卡</button></p>
          <p>🎧 <strong>《聖經速讀》</strong>每日 07:00 一章{speedChapter ? `・今日 ${speedChapter.book} ${speedChapter.chapter}` : ""}
            <a className="ml-2 font-bold text-[var(--accent)] underline" href={speedReadUrl} target="_blank" rel="noreferrer" aria-label="去晨光聖經速讀影片">晨光頻道睇影片 ↗</a></p>
          <p>📖 <strong>《每日一節》</strong>每日 08:00 一節經文加反思（節目籌備中，網站每日金句照常更新）
            <a className="ml-2 font-bold text-[var(--accent)] underline" href={ML_YOUTUBE} target="_blank" rel="noreferrer" aria-label="晨光YouTube頻道">晨光 YouTube ↗</a></p>
        </div>
      </section>

      <section className={card} aria-label={t("lifeSeason")}>
        <h3 className="mb-1 text-lg font-black">{t("lifeSeason")}</h3>
        <p className="mb-3 text-sm text-[var(--dim)]">由種子（Lv.1）到榮光（Lv.34），靠每日累計逐階成長；每階門檻寫喺卡上（例如幼苗 Lv.3）。已進化到第 {stageIdx + 1} / {STAGES.length} 階。</p>
        <div className="grid grid-cols-3 gap-2">
          {STAGES.map((st, i) => (
            <div key={st.name} className={`rounded-2xl border p-3 text-center ${i === stageIdx ? "border-[var(--accent)] bg-[var(--surface2)]" : "border-[var(--border)]"} ${i > stageIdx ? "opacity-55" : ""}`}>
              <div className="flex justify-center text-[var(--accent)]">
                {i < stageIdx ? <Check size={26} /> : i === stageIdx ? <Sprout size={26} /> : <Leaf size={26} />}
              </div>
              <p className="font-serif-tc text-lg font-black">{st.name}</p>
              <p className="text-xs text-[var(--dim)]">Lv.{st.minLevel}+</p>
              <p className="text-xs font-bold text-[var(--accent)]">{i < stageIdx ? t("reached") : i === stageIdx ? t("current") : ""}</p>
              <p className="mt-1 text-xs leading-snug text-[var(--dim)]">{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card} aria-label={t("companion")}>
        <h3 className="mb-3 text-lg font-black">{t("companion")}</h3>
        {([
          ["靈修工具", [["memorize", t("memorize")], ["templates", t("templates")], ["copybook", t("copywriting")], ["biblemap", t("bibleMap")]]],
          ["成長回顧", [["challenges", t("challenges")], ["grace", t("graceReview")], ["badges", t("badges")], ["notes", t("worshipNotes")]]],
          ["分享與設定", [["sharepack", t("sharePack")], ["export", t("export")], ["links", t("customLinks")], ["roadmap", t("roadmap")]]],
        ] as [string, [string, string][]][]).map(([group, items]) => (
          <div key={group} className="mb-3 last:mb-0">
            <p className="mb-1.5 text-sm font-black text-[var(--dim)]">{group}</p>
            <div className="grid grid-cols-2 gap-2">
              {items.map(([key, label]) => (
                <button key={key} type="button" className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-3 text-left font-bold"
                  aria-label={label} onClick={() => setPanel(key)}>{label}</button>
              ))}
            </div>
          </div>
        ))}
        {(safeHref(settings.links.worship) || safeHref(settings.links.morningLight) || safeHref(settings.links.night)) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {safeHref(settings.links.worship) && <a className={btnGhost} href={safeHref(settings.links.worship) ?? undefined} target="_blank" rel="noreferrer">敬拜歌單</a>}
            {safeHref(settings.links.morningLight) && <a className={btnGhost} href={safeHref(settings.links.morningLight) ?? undefined} target="_blank" rel="noreferrer">晨光網站</a>}
            {safeHref(settings.links.night) && <a className={btnGhost} href={safeHref(settings.links.night) ?? undefined} target="_blank" rel="noreferrer">夜安睡前靈修</a>}
          </div>
        )}
      </section>
    </div>
  );

  const toggleExtra = (key: "worship" | "memorize" | "intercede" | "kindness" | "rest") => {
    const ex = parseExtras(draft);
    const next = { ...draft, extras: JSON.stringify({ ...ex, [key]: !ex[key] }) };
    saveDraft(next);
    if (!ex[key]) toast("+10 " + t("points"));
  };
  const setCustomDone = (task: CustomTask, patch: Partial<CustomDone>) => {
    const ex = parseExtras(draft);
    const prev = ex.custom?.[task.id] ?? { done: false, at: "", value: "", note: "", skipped: false, points: task.points, dimension: task.dimension, name: task.name };
    const merged: CustomDone = { ...prev, ...patch, points: task.points, dimension: task.dimension, name: task.name };
    if (merged.done && !prev.done) { merged.at = nowTime(); toast(`+${task.points} ${t("points")}`); }
    saveDraft({ ...draft, extras: JSON.stringify({ ...ex, custom: { ...(ex.custom ?? {}), [task.id]: merged } }) });
  };
  const dueCustom = settings.customTasks.filter((task) => taskDue(task, selectedDate, settings.challenge))
    .sort((a, b) => a.sort - b.sort);

  const renderToday = () => {
    if (settings.sabbath && selectedDate === today) {
      return (
        <div className="space-y-4">
          <section className={card} aria-label={t("sabbath")}>
            <h2 className="font-serif-tc text-3xl font-black">🕊️ {t("sabbath")}</h2>
            <p className="mt-2 text-[var(--dim)]">今日唔催任務。安靜享受神嘅同在，讀一節經文、數算感恩、安息禱告就夠。</p>
            <p className="mt-4 font-serif-tc text-xl font-bold">「{verse.text}」</p>
            <p className="font-bold text-[var(--dim)]">{verse.ref}</p>
            <p className="mt-3 leading-relaxed">{PRAYER_TEMPLATES.find((x) => x.id === "sleep")?.body}</p>
            <div className="mt-4"><Timer lang={lang} onRunningChange={setTimerActive} /></div>
            <button type="button" className={btnGhost + " mt-4"} aria-label="關閉安息日模式"
              onClick={() => updateSettings({ sabbath: false })}>關閉安息日模式</button>
          </section>
          {renderCoreCard("gratitude")}
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button type="button" className={btnGhost} aria-label={t("prevDay")} onClick={() => setSelectedDate(addDays(selectedDate, -1))}><ChevronLeft size={18} /></button>
          <div className="min-w-0 flex-1 text-center">
            <h2 className="truncate text-xl font-black">{selectedDate === today ? "今日任務" : fmtDate(selectedDate, lang)} {coreCount(draft)}/5</h2>
            <p className="text-sm text-[var(--dim)]">{fmtDate(selectedDate, lang)}{selectedDate !== today ? "（補寫／修改過去日子）" : ""}</p>
          </div>
          <button type="button" className={btnGhost} aria-label={t("nextDay")} disabled={selectedDate >= today}
            onClick={() => setSelectedDate(addDays(selectedDate, 1))}><ChevronRight size={18} /></button>
          {selectedDate !== today && (
            <button type="button" className={btnGold} aria-label={t("backToday")} onClick={() => setSelectedDate(today)}>{t("backToday")}</button>
          )}
        </div>
        <input type="date" aria-label="選擇日期" className={inputCls} value={selectedDate} max={today}
          onChange={(e) => { if (e.target.value) setSelectedDate(e.target.value); }} />

        <section className={card} aria-label={t("moodToday")}>
          <p className="mb-2 font-black">{t("moodToday")}</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button key={m} type="button" className={chip(draft.mood === m)} aria-pressed={draft.mood === m} aria-label={`心情 ${m}`}
                onClick={() => {
                  saveDraft({ ...draft, mood: draft.mood === m ? "" : m });
                  if (m === "憂慮" || m === "傷心") {
                    pushPopup({
                      key: `comfort-${today}-${m}`, title: "💛 神靠近你",
                      body: `「${MOOD_VERSES[m]?.text}」（${MOOD_VERSES[m]?.ref}）\n慢慢呼吸，安靜一陣。你唔使一個人捱，可以聯絡信任嘅人傾吓。`,
                      actions: [
                        { label: t("timer"), run: () => { setOpenCard("morning"); setPopup(null); } },
                        { label: t("close"), run: () => setPopup(null) },
                      ],
                    }, "care");
                  }
                }}>{m}</button>
            ))}
          </div>
          {draft.mood && MOOD_VERSES[draft.mood] && (
            <p className="mt-3 rounded-xl bg-[var(--surface2)] p-3">
              「{MOOD_VERSES[draft.mood]!.text}」<span className="font-bold text-[var(--dim)]">（{MOOD_VERSES[draft.mood]!.ref}）</span>
              <button type="button" className="ml-2 font-bold text-[var(--accent)]" aria-label="朗讀安慰經文"
                onClick={() => speakNow(MOOD_VERSES[draft.mood]!.text)}>{t("readAloud")}</button>
            </p>
          )}
        </section>

        {settings.core.order.filter((id) => !settings.core.hidden.includes(id)).map((id) => renderCoreCard(id))}
        {settings.core.hidden.length > 0 && (
          <p className="text-center text-sm text-[var(--dim)]">有 {settings.core.hidden.length} 項核心任務已收起（設定可還原）</p>
        )}

        {dueCustom.length > 0 && (
          <section className="space-y-2" aria-label={t("customTasks")}>
            <h3 className="text-lg font-black">{t("customTasks")}</h3>
            {dueCustom.map((task) => {
              const st = parseExtras(draft).custom?.[task.id];
              return (
                <div key={task.id} className={`${card} flex flex-wrap items-center gap-3 ${st?.done ? "border-[var(--accent)]" : ""}`}>
                  <button type="button" aria-label={`${task.name} ${st?.done ? "已完成" : "標記完成"}`} aria-pressed={!!st?.done}
                    onClick={() => setCustomDone(task, { done: !st?.done, skipped: false })}
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl ${st?.done ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border-2 border-[var(--border)]"}`}
                    style={st?.done ? undefined : { color: task.color }}>
                    {st?.done ? <Check size={22} strokeWidth={3} /> : task.icon || "✦"}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="font-black">{task.name}{task.required ? "（必做）" : ""}</p>
                    <p className="text-sm text-[var(--dim)]">{task.dimension}・{task.desc}{st?.done && st.at ? `・${st.at} 完成` : ""}{st?.skipped ? "・已略過（唔扣分）" : ""}</p>
                  </div>
                  <span className="rounded-full bg-[var(--surface2)] px-3 py-1 text-sm font-black text-[var(--accent)]">+{task.points}</span>
                  {task.recordType !== "check" && (
                    <input aria-label={`${task.name} 記錄`} className={inputCls + " w-full sm:w-52"}
                      placeholder={task.recordType === "text" ? "寫低記錄…" : task.recordType === "number" ? "數字（如章數）" : task.recordType === "minutes" ? "時長（分鐘）" : "次數"}
                      inputMode={task.recordType === "text" ? "text" : "numeric"}
                      value={st?.value ?? ""}
                      onChange={(e) => {
                        const ex = parseExtras(draft);
                        const prev = ex.custom?.[task.id] ?? { done: false, at: "", value: "", note: "", skipped: false, points: task.points, dimension: task.dimension, name: task.name };
                        draftDirty.current = true;
                        setDraft({ ...draft, extras: JSON.stringify({ ...ex, custom: { ...(ex.custom ?? {}), [task.id]: { ...prev, value: e.target.value } } }) });
                      }}
                      onBlur={flushDraft} />
                  )}
                  {!st?.done && !st?.skipped && (
                    <button type="button" className={chip(false)} aria-label={`略過 ${task.name}`}
                      onClick={() => setCustomDone(task, { skipped: true })}>{t("skip")}</button>
                  )}
                  {st?.skipped && !st?.done && (
                    <button type="button" className={chip(false)} aria-label={`取消略過 ${task.name}`}
                      onClick={() => setCustomDone(task, { skipped: false })}>取消略過</button>
                  )}
                </div>
              );
            })}
          </section>
        )}
        {advanced && (
          <button type="button" className={btnGhost + " w-full"} aria-label="管理自訂任務" onClick={() => setPanel("custom")}>
            ＋ 管理{t("customTasks")}／{t("templateLibrary")}
          </button>
        )}

        {advanced && (
          <section className={card} aria-label={t("extras")}>
            <h3 className="mb-2 font-black">{t("extras")}</h3>
            <div className="flex flex-wrap gap-2">
              {([["worship", "敬拜一首"], ["memorize", "背誦金句"], ["intercede", "為一人代禱"], ["kindness", "行一件小善事"], ["rest", "安息／禁食記錄"]] as const).map(([key, label]) => {
                const on = !!parseExtras(draft)[key];
                return (
                  <button key={key} type="button" className={chip(on)} aria-pressed={on} aria-label={`${label} ${on ? "已完成" : ""}`}
                    onClick={() => toggleExtra(key)}>{on ? "✓ " : ""}{label} +10</button>
                );
              })}
            </div>
          </section>
        )}

        <section className={card} aria-label={t("prayerList")}>
          <h3 className="mb-2 font-black">🙏 {t("prayerList")}</h3>
          <div className="mb-3 flex flex-wrap gap-2">
            <input {...FIELDS.addPrayer.title} aria-label="代禱事項" className={inputCls + " min-w-40 flex-1"} placeholder="為邊個／邊件事代禱？"
              value={newPrayer.title} onChange={(e) => setNewPrayer({ ...newPrayer, title: e.target.value })} />
            <select aria-label="代禱分類" className={inputCls + " w-auto"} value={newPrayer.category}
              onChange={(e) => setNewPrayer({ ...newPrayer, category: e.target.value })}>
              {["自己", "家人", "朋友", "教會", "世界"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button type="button" className={chip(newPrayer.visibility === "shareable")} aria-label="代禱可分享標記"
              onClick={() => setNewPrayer({ ...newPrayer, visibility: newPrayer.visibility === "shareable" ? "private" : "shareable" })}>
              {newPrayer.visibility === "shareable" ? "可分享" : "私人"}
            </button>
            {newPrayer.visibility === "shareable" && (
              <span className="w-full text-sm text-[var(--dim)]">可分享：已登入群組成員會睇到標題、分類同蒙應允見證（筆記唔會分享）。</span>
            )}
            <button type="button" className={btnGold} aria-label={t("addPrayer")}
              onClick={async () => {
                if (!newPrayer.title.trim()) { toast("先寫代禱事項"); return; }
                await api.addPrayer({ title: newPrayer.title.trim(), category: newPrayer.category, note: "", visibility: newPrayer.visibility, createdDate: today });
                setNewPrayer({ ...newPrayer, title: "" }); invalidate(); toast("已加入代禱清單");
              }}><Plus size={16} className="inline" />新增</button>
          </div>
          <ul className="space-y-2">
            {prayers.filter((p) => p.status === "active").map((p) => (
              <li key={p.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`min-w-0 flex-1 font-bold ${privacyClass}`}>{p.title}
                    <span className="ml-2 text-sm font-normal text-[var(--dim)]">{p.category}・{p.visibility === "shareable" ? "可分享" : "私人"}・已代禱 {p.prayCount} 次</span>
                  </span>
                  <button type="button" className={chip(p.visibility === "shareable")} aria-label={`代禱 ${p.title} 私隱切換`}
                    onClick={() => {
                      if (p.visibility === "shareable") void api.updatePrayer({ ...p, visibility: "private" }).then(() => { invalidate(); toast("已改返私人"); });
                      else setConfirm({
                        title: "標記為可分享？",
                        body: "已登入嘅群組成員會睇到標題、分類、狀態同蒙應允見證；代禱筆記唔會分享。隨時可以改返私人。",
                        confirmLabel: "標記可分享",
                        onConfirm: () => void api.updatePrayer({ ...p, visibility: "shareable" }).then(() => { invalidate(); toast("已標記可分享"); }),
                      });
                    }}>{p.visibility === "shareable" ? "可分享 ✓" : "私人"}</button>
                  <button type="button" className={chip(p.lastPrayedDate === today)} aria-label={`今日為 ${p.title} 代禱`}
                    onClick={() => void markPrayed(p)}>{p.lastPrayedDate === today ? "✓ " : ""}{t("prayToday")}</button>
                  <button type="button" className={chip(false)} aria-label={`標記 ${p.title} 已蒙應允`}
                    onClick={() => setAnswering({ id: p.id, testimony: "" })}>{t("answered")}</button>
                  <button type="button" className="rounded-full p-2 text-[var(--dim)]" aria-label={`刪除代禱 ${p.title}`}
                    onClick={() => setConfirm({ title: "刪除代禱事項？", body: `「${p.title}」會被刪除，唔可以復原。`, confirmLabel: t("delete"), onConfirm: async () => { await api.deletePrayer({ id: p.id }); invalidate(); } })}>
                    <Trash2 size={18} />
                  </button>
                </div>
                {answering?.id === p.id && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input aria-label="蒙應允見證" className={inputCls + " min-w-40 flex-1"} placeholder={p.visibility === "shareable" ? "見證（可分享，群組會睇到）：神點樣應允？" : "見證：神點樣應允？"}
                      value={answering.testimony} onChange={(e) => setAnswering({ id: p.id, testimony: e.target.value })} />
                    <button type="button" className={btnGold} aria-label="確認已蒙應允"
                      onClick={async () => {
                        await api.updatePrayer({ ...p, status: "answered", answeredDate: today, testimony: answering.testimony });
                        setAnswering(null); invalidate(); toast("感謝主！+50 " + t("points"));
                      }}>{t("confirm")}</button>
                  </div>
                )}
              </li>
            ))}
            {prayers.filter((p) => p.status === "active").length === 0 && <li className="text-[var(--dim)]">未有代禱事項，新增第一項啦。</li>}
          </ul>
          {prayers.some((p) => p.status === "answered") && (
            <div className="mt-3">
              <p className="mb-1 font-black text-[var(--accent)]">🌟 蒙應允紀念</p>
              <ul className="space-y-1 text-sm">
                {prayers.filter((p) => p.status === "answered").map((p) => (
                  <li key={p.id}>✓ {p.title}{p.testimony ? `——${p.testimony}` : ""} <span className="text-[var(--dim)]">（{p.answeredDate}）</span></li>
                ))}
              </ul>
            </div>
          )}
          {sharedPrayers.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 font-black">🤝 群組可分享代禱</p>
              <ul className="space-y-2">
                {sharedPrayers.map((p) => (
                  <li key={p.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 font-bold">
                        {p.status === "answered" ? "🌟 " : ""}{p.title}
                        <span className="ml-2 text-sm font-normal text-[var(--dim)]">
                          {p.category}・已代禱 {p.prayCount} 次
                          {p.status === "answered" && p.answeredDate ? `・${p.answeredDate} 蒙應允` : ""}
                        </span>
                      </span>
                      {p.status === "active" && (
                        <button type="button" className={chip(false)} aria-label={`今日為群組代禱 ${p.title} 代禱`}
                          onClick={() => void markPrayed(p)}>{t("prayToday")}</button>
                      )}
                    </div>
                    {p.testimony && <p className="mt-1 text-sm text-[var(--dim)]">見證：{p.testimony}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    );
  };

  const renderTree = () => (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-black">{t("tree")}</h2>
        <p className="text-[var(--dim)]">五系逐格點亮，靠每日累計。未解鎖唔會鎖死，慢慢行就得。已點亮 {DIMENSIONS.reduce((n, d) => n + MILESTONES[d].filter((m) => dims[d] >= m.count).length, 0)} / 25 格。</p>
      </div>
      {DIMENSIONS.map((dim) => (
        <section key={dim} className={card} aria-label={`${dim}系`}>
          <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--accent)] text-[var(--accent)]"><TreeDeciduous size={20} /></span>
            {dim}系<span className="ml-auto text-sm text-[var(--dim)]">累計 {dims[dim]} 次</span>
          </h3>
          <ol className="space-y-0">
            {MILESTONES[dim].map((m, i) => {
              const unlocked = dims[dim] >= m.count;
              const pct = Math.min(100, Math.round((dims[dim] / m.count) * 100));
              return (
                <li key={m.name} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < MILESTONES[dim].length - 1 && <span className={`absolute left-[21px] top-11 h-[calc(100%-40px)] w-0.5 ${unlocked ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`} />}
                  <span className={`z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${unlocked ? "bg-[var(--accent)] text-[var(--on-accent)] glow-pulse" : "border-2 border-[var(--border)] text-[var(--dim)]"}`}>
                    {unlocked ? <Check size={22} strokeWidth={3} /> : <Leaf size={20} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-black">{m.name} {unlocked && <span className="text-sm text-[var(--accent)]">已點亮</span>}</p>
                    <p className="text-sm text-[var(--dim)]">累計{dim} {m.count} 次・獎勵徽章</p>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.name}進度`}>
                      <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-sm text-[var(--dim)]">{Math.min(dims[dim], m.count)} / {m.count} 次</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );

  const [calMonth, setCalMonth] = useState(today.slice(0, 7));
  const renderCalendar = (onPick?: (date: string) => void) => {
    const [y = 2027, m = 1] = calMonth.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells: (string | null)[] = [...Array.from({ length: first.getDay() }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`)];
    return (
      <div>
        <div className="mb-2 flex items-center justify-between">
          <button type="button" className={btnGhost} aria-label="上一個月" onClick={() => { const d = new Date(y, m - 2, 1); setCalMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }}><ChevronLeft size={18} /></button>
          <p className="font-black">{y}年{m}月</p>
          <button type="button" className={btnGhost} aria-label="下一個月" onClick={() => { const d = new Date(y, m, 1); setCalMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }}><ChevronRight size={18} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--dim)]">
          {["日", "一", "二", "三", "四", "五", "六"].map((w) => <span key={w}>{w}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            if (!date) return <span key={i} />;
            const day = dayMap.get(date);
            const count = day ? coreCount(day) : 0;
            const bg = count === 0 ? "bg-[var(--surface2)] text-[var(--dim)]"
              : count <= 2 ? "bg-amber-900/70 text-amber-100"
              : count <= 4 ? "bg-amber-600 text-white" : "bg-[var(--accent)] text-[var(--on-accent)]";
            return (
              <button key={date} type="button" aria-label={`${date} 完成 ${count}/5`}
                onClick={() => onPick?.(date)}
                className={`aspect-square rounded-lg text-sm font-bold ${bg} ${date === today ? "ring-2 ring-[var(--text)]" : ""}`}>
                {Number(date.slice(8))}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-[var(--dim)]">顏色越金，當日完成越多（0–5 項）。撳日子可睇記錄。</p>
      </div>
    );
  };

  const weekStart = addDays(today, -parseDate(today).getDay());
  const reviewSummary = (from: string, to: string) => {
    const inRange = days.filter((d) => d.date >= from && d.date <= to);
    const active = inRange.filter((d) => coreCount(d) > 0).length;
    const gratitudes = inRange.filter((d) => d.gratitude.trim());
    const journals = inRange.filter((d) => d.journal.trim() || d.soapA.trim());
    const answered = prayers.filter((p) => p.status === "answered" && p.answeredDate >= from && p.answeredDate <= to);
    const pts = inRange.reduce((s, d) => s + dayPoints(d, settings), 0);
    return { inRange, active, gratitudes, journals, answered, pts };
  };
  const sharePackText = () => {
    const r = reviewSummary(weekStart, today);
    // Only gratitude explicitly marked shareable (or already shared) goes
    // into group text — private gratitude is never included as a fallback.
    const mine = r.gratitudes
      .filter((d) => d.gratitudeVisibility === "shareable" || d.gratitudeShared === 1)
      .map((d) => `・${d.date}：${d.gratitude.trim()}`);
    const theirs = sharedGratitude
      .filter((g) => g.date >= weekStart && g.date <= today)
      .map((g) => `・${g.date}：${g.gratitude}`);
    const list = [...mine, ...theirs].join("\n");
    const answeredShared = sharedPrayers.filter(
      (p) => p.status === "answered" && p.answeredDate >= weekStart && p.answeredDate <= today,
    );
    const answeredTitles = [...r.answered, ...answeredShared].map((p) => p.title);
    return `【本週感恩分享包 ${weekStart} 至 ${today}】\n本週靈修 ${r.active} 日，感恩事項：\n${list || "（未有標記「可分享」嘅感恩事項）"}\n${answeredTitles.length ? `蒙應允禱告：${answeredTitles.join("、")}\n` : ""}「要常常喜樂，不住地禱告，凡事謝恩。」（帖撒羅尼迦前書 5:16-18）`;
  };

  const renderFootprint = () => {
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
    let acc = 0;
    const curve = sorted.map((d) => { acc += dayPoints(d, settings); return { date: d.date.slice(5), points: acc }; });
    const last30 = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29));
    const rate = Math.round((last30.filter((date) => { const d = dayMap.get(date); return d && coreCount(d) >= 3; }).length / 30) * 100);
    const week = reviewSummary(weekStart, today);
    const month = reviewSummary(`${today.slice(0, 8)}01`, today);
    const tagCounts = new Map<string, number>();
    const moodCounts = new Map<string, number>();
    const catCounts = new Map<string, number>();
    for (const d of days) {
      d.tags.split(/[,，、]/).map((x) => x.trim()).filter(Boolean).forEach((x) => tagCounts.set(x, (tagCounts.get(x) ?? 0) + 1));
      if (d.mood) moodCounts.set(d.mood, (moodCounts.get(d.mood) ?? 0) + 1);
      if (d.gratitudeCategory) catCounts.set(d.gratitudeCategory, (catCounts.get(d.gratitudeCategory) ?? 0) + 1);
    }
    const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-black">{t("footprint")}</h2>
          <p className="text-[var(--dim)]">回頭看，才知道自己走了多遠。累計 {streak.total} 日・最長連續 {streak.longest} 日・近 30 日{t("completionRate")} {rate}%（每日完成 ≥3 項）。</p>
        </div>
        <section className={card} aria-label={t("growthCurve")}>
          <h3 className="mb-2 font-black">📈 {t("growthCurve")}（目前 Lv.{lvl.level}）</h3>
          {curve.length > 1 ? (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={curve} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                  <XAxis dataKey="date" tick={{ fill: "var(--dim)", fontSize: 12 }} />
                  <YAxis tick={{ fill: "var(--dim)", fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)" }} />
                  <Line type="monotone" dataKey="points" name={t("points")} stroke="#f5c518" strokeWidth={3} dot={{ r: 3, fill: "#f5c518" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-[var(--dim)]">完成多幾日任務，呢度就會出現你嘅成長曲線。</p>}
        </section>
        <section className={card} aria-label={t("dimensionTotals")}>
          <h3 className="mb-3 font-black">👣 {t("dimensionTotals")}</h3>
          {DIMENSIONS.map((dim) => {
            const max = Math.max(1, ...DIMENSIONS.map((d) => dims[d]));
            return (
              <div key={dim} className="mb-2 flex items-center gap-3">
                <span className="w-12 font-black">{dim}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface2)]">
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.round((dims[dim] / max) * 100)}%` }} />
                </div>
                <span className="w-14 text-right font-bold">{dims[dim]} 次</span>
              </div>
            );
          })}
        </section>
        <section className={card} aria-label={t("calendar")}>
          <h3 className="mb-2 font-black">🗓️ {t("calendar")}</h3>
          {renderCalendar((date) => { setSelectedDate(date); setTab("records"); })}
        </section>
        {([["weekly", t("weeklyReview"), week], ["monthly", t("monthlyReview"), month]] as const).map(([key, label, r]) => (
          <section key={key} className={card} aria-label={label}>
            <h3 className="mb-2 font-black">🌿 {label}</h3>
            <p className="text-[var(--dim)]">靈修 {r.active} 日・獲得 {r.pts} 點・札記 {r.journals.length} 篇・感恩 {r.gratitudes.length} 件・蒙應允 {r.answered.length} 項</p>
            {r.gratitudes.slice(-3).map((d) => <p key={d.date} className={`mt-1 ${privacyClass}`}>💛 {d.date}：{d.gratitude.trim()}</p>)}
            {r.answered.map((p) => <p key={p.id} className="mt-1">🌟 蒙應允：{p.title}{p.testimony ? `——${p.testimony}` : ""}</p>)}
            {key === "weekly" && (
              <button type="button" className={btnGold + " mt-3"} aria-label="複製本週感恩分享包"
                onClick={() => setSharePreview({ title: "分享前預覽・本週感恩分享包", text: sharePackText(), warning: "只包括標記「可分享」嘅感恩同蒙應允禱告。確認內容先複製去群組。", confirmLabel: "確認複製", onConfirm: () => void copyText(sharePackText()).then((ok) => toast(ok ? t("copied") : "複製失敗")) })}>
                <Copy size={16} className="mr-1 inline" />{t("sharePack")}
              </button>
            )}
          </section>
        ))}
        <section className={card} aria-label={t("insights")}>
          <h3 className="mb-2 font-black">🔎 {t("insights")}</h3>
          <p className="text-sm text-[var(--dim)]">溫和呈現，唔作因果結論。</p>
          <p className="mt-2"><strong>感恩分類：</strong>{top(catCounts).map(([k, v]) => `${k} ${v}`).join("・") || "未有"}</p>
          <p className="mt-1"><strong>常用標籤：</strong>{top(tagCounts).map(([k, v]) => `#${k} ${v}`).join("・") || "未有"}</p>
          <p className="mt-1"><strong>心情分佈：</strong>{top(moodCounts).map(([k, v]) => `${k} ${v}`).join("・") || "未有"}</p>
          <button type="button" className={btnGhost + " mt-3"} aria-label={t("wallpaper")}
            onClick={() => void openShareCardPreview(`生命季節・${STAGES[stageIdx]?.name}`, mlVerse?.text ?? verse.text, `${mlVerse?.ref ?? verse.ref}・Lv.${lvl.level}`, "季節壁紙.png", true)}>
            <Download size={16} className="mr-1 inline" />{t("wallpaper")}
          </button>
        </section>
      </div>
    );
  };

  const [search, setSearch] = useState("");
  const [recordFilter, setRecordFilter] = useState<"all" | "journal" | "gratitude" | "prayer">("all");
  const [expandedDay, setExpandedDay] = useState<string>("");
  const dayMatches = (d: Day) => {
    if (recordFilter === "journal" && !(d.journal.trim() || d.soapS.trim() || d.soapO.trim() || d.soapA.trim())) return false;
    if (recordFilter === "gratitude" && !d.gratitude.trim()) return false;
    if (recordFilter === "prayer" && !(d.morningNote.trim() || d.middayNote.trim() || d.eveningNote.trim())) return false;
    if (!search.trim()) return true;
    const ex = parseExtras(d);
    const hay = [d.date, d.readingRef, d.journal, d.soapS, d.soapO, d.soapA, d.soapP, d.morningNote, d.middayNote, d.eveningNote, d.gratitude, d.tags, d.mood,
      ...Object.values(ex.custom ?? {}).map((c) => `${c.name} ${c.value} ${c.note}`)].join(" ");
    return hay.toLowerCase().includes(search.trim().toLowerCase());
  };
  const deleteDayItem = (day: Day, item: string) => {
    const next = { ...day };
    if (item === "journal") { next.journal = ""; next.soapS = ""; next.soapO = ""; next.soapA = ""; next.soapP = ""; }
    if (item === "gratitude") { next.gratitude = ""; next.gratitudeShared = 0; }
    if (item === "morning") { next.morningNote = ""; next.morningDone = 0; next.morningAt = ""; }
    if (item === "midday") { next.middayNote = ""; next.middayDone = 0; next.middayAt = ""; }
    if (item === "evening") { next.eveningNote = ""; next.eveningDone = 0; next.eveningAt = ""; }
    void api.saveDay(next).then(() => { invalidate(); toast("已刪除該項"); });
  };
  const renderRecords = () => {
    const list = [...days].sort((a, b) => b.date.localeCompare(a.date)).filter(dayMatches);
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-black">{t("records")}</h2>
          <p className="text-[var(--dim)]">睇回每日所記錄嘅全部內容，可搜尋、篩選、補寫修改。</p>
        </div>
        <section className={card} aria-label="月曆選日">
          {renderCalendar((date) => { setSelectedDate(date); setExpandedDay(date); })}
        </section>
        <div className="relative">
          <Search size={18} className="absolute left-3 top-3.5 text-[var(--dim)]" />
          <input aria-label={t("search")} className={inputCls + " pl-10"} placeholder={t("search")}
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="記錄篩選">
          {([["all", t("all")], ["journal", t("journal")], ["gratitude", t("gratitude")], ["prayer", t("prayer")]] as const).map(([key, label]) => (
            <button key={key} type="button" className={chip(recordFilter === key)} aria-pressed={recordFilter === key}
              aria-label={`篩選 ${label}`} onClick={() => setRecordFilter(key)}>{label}</button>
          ))}
          <button type="button" className={btnGold} aria-label={t("export")} onClick={() => setPanel("export")}>
            <Download size={16} className="mr-1 inline" />{t("export")}
          </button>
        </div>
        {list.length === 0 && <p className={card + " text-[var(--dim)]"}>{days.length === 0 ? t("emptyRecords") : "搵唔到符合嘅記錄，試吓改搜尋字。"}</p>}
        {list.map((d) => {
          const open = expandedDay === d.date;
          const ex = parseExtras(d);
          return (
            <article key={d.date} className={card} aria-label={`${d.date} 記錄`}>
              <button type="button" className="flex w-full items-center gap-2 text-left" aria-expanded={open}
                aria-label={`${d.date} 詳情`} onClick={() => setExpandedDay(open ? "" : d.date)}>
                <span className="font-black">{fmtDate(d.date, lang)}</span>
                <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5 text-sm font-bold text-[var(--accent)]">{coreCount(d)}/5</span>
                {d.mood && <span className="text-sm text-[var(--dim)]">{d.mood}</span>}
                <span className="ml-auto text-sm text-[var(--dim)]">{dayPoints(d, settings)} 點</span>
              </button>
              <p className={`mt-1 truncate text-sm text-[var(--dim)] ${privacyClass}`}>
                {[d.readingRef, d.gratitude.trim(), d.journal.trim()].filter(Boolean).join("・") || "（未有文字記錄）"}
              </p>
              {open && (
                <div className={`mt-3 space-y-2 text-[15px] leading-relaxed ${privacyClass}`}>
                  <p>🌅 {t("morning")}：{d.morningDone ? `✓ ${d.morningAt}` : "未完成"}{d.morningNote && `——${d.morningNote}`}</p>
                  <p>📖 {t("reading")}：{d.readingDone ? `✓ ${d.readingAt}` : "未完成"}{d.readingRef && `・${d.readingRef}`}</p>
                  {d.soapS && <p><strong>S 經文：</strong>{d.soapS}</p>}
                  {d.soapO && <p><strong>O 觀察：</strong>{d.soapO}</p>}
                  {d.soapA && <p><strong>A 應用：</strong>{d.soapA}</p>}
                  {d.soapP && <p><strong>P 禱告：</strong>{d.soapP}</p>}
                  {d.journal && <p><strong>{t("journal")}：</strong>{d.journal}</p>}
                  <p>☀️ {t("midday")}：{d.middayDone ? `✓ ${d.middayAt}` : "未完成"}{d.middayNote && `——${d.middayNote}`}</p>
                  <p>🌙 {t("evening")}：{d.eveningDone ? `✓ ${d.eveningAt}` : "未完成"}{d.eveningNote && `——${d.eveningNote}`}</p>
                  {d.gratitude.trim() && <p>💛 {t("gratitude")}：{d.gratitude}{d.gratitudeCategory && `（${d.gratitudeCategory}）`}{d.gratitudeShared ? "・已分享" : ""}</p>}
                  {d.tags && <p className="text-[var(--dim)]">標籤：{d.tags}</p>}
                  {Object.values(ex.custom ?? {}).filter((c) => c.done || c.value).map((c, i) => (
                    <p key={i}>✦ {c.name}：{c.done ? `✓ ${c.at}` : ""}{c.value && ` ${c.value}`}</p>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" className={btnGold} aria-label={`${t("edit")} ${d.date}`}
                      onClick={() => { setSelectedDate(d.date); draftDate.current = ""; setTab("today"); }}>{t("edit")}</button>
                    {([["journal", "刪札記"], ["gratitude", "刪感恩"], ["morning", "刪早禱"], ["evening", "刪晚禱"]] as const).map(([item, label]) => (
                      <button key={item} type="button" className={chip(false)} aria-label={`${label} ${d.date}`}
                        onClick={() => setConfirm({ title: `${label}？`, body: `${d.date} 嘅呢項記錄會被刪除，唔可以復原。`, confirmLabel: t("delete"), onConfirm: () => deleteDayItem(d, item) })}>{label}</button>
                    ))}
                    <button type="button" className="rounded-full bg-red-900/60 px-4 py-2 font-bold text-red-100" aria-label={`刪除 ${d.date} 全日記錄`}
                      onClick={() => setConfirm({ title: "刪除全日記錄？", body: `${d.date} 全部記錄會被刪除，唔可以復原。`, confirmLabel: t("delete"), onConfirm: async () => { await api.deleteDay({ date: d.date }); invalidate(); toast("已刪除"); } })}>
                      刪全日
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    );
  };

  const [exportRange, setExportRange] = useState({ from: addDays(today, -29), to: today });
  const [exportInclude, setExportInclude] = useState({ tasks: true, journal: true, gratitude: true, prayer: true, stats: true });
  const [printView, setPrintView] = useState<string | null>(null);
  const exportDays = days.filter((d) => d.date >= exportRange.from && d.date <= exportRange.to)
    .sort((a, b) => a.date.localeCompare(b.date));
  const buildExport = (format: "csv" | "json" | "md") => {
    const rangePrayers = prayers.filter((p) => (p.createdDate >= exportRange.from && p.createdDate <= exportRange.to) || (p.answeredDate >= exportRange.from && p.answeredDate <= exportRange.to));
    if (format === "json") {
      // JSON is always a FULL backup (import replaces records, so a
      // range-limited file would silently lose everything outside the range).
      return JSON.stringify({
        app: "個人靈修（晨光附屬產品）", exportedAt: new Date().toISOString(), fullBackup: true,
        days: [...days].sort((a, b) => a.date.localeCompare(b.date)),
        prayers, memorize: memos, notes, customTasks: settings.customTasks,
        settingsJson: JSON.stringify(settings),
      }, null, 2);
    }
    if (format === "csv") {
      // Neutralize spreadsheet formula injection: a cell starting with
      // =, +, -, @ (or tab/CR) gets an apostrophe prefix before quoting.
      const esc = (v: string | number) => {
        const s = String(v);
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      const rows = [["日期", "早禱", "早禱時間", "早禱筆記", "讀經", "讀經時間", "經文範圍", "SOAP經文", "SOAP觀察", "SOAP應用", "SOAP禱告", "札記", "午禱", "午禱筆記", "晚禱", "晚禱筆記", "感恩", "感恩分類", "感恩私隱", "已分享", "心情", "標籤", "點數", "延伸任務", "自訂任務"].join(",")];
      for (const d of exportDays) {
        const ex = parseExtras(d);
        rows.push([
          d.date, d.morningDone, esc(d.morningAt), esc(exportInclude.prayer ? d.morningNote : ""),
          d.readingDone, esc(d.readingAt), esc(d.readingRef),
          esc(exportInclude.journal ? d.soapS : ""), esc(exportInclude.journal ? d.soapO : ""),
          esc(exportInclude.journal ? d.soapA : ""), esc(exportInclude.journal ? d.soapP : ""),
          esc(exportInclude.journal ? d.journal : ""),
          d.middayDone, esc(exportInclude.prayer ? d.middayNote : ""),
          d.eveningDone, esc(exportInclude.prayer ? d.eveningNote : ""),
          esc(exportInclude.gratitude ? d.gratitude : ""), esc(d.gratitudeCategory),
          esc(d.gratitudeVisibility), d.gratitudeShared, esc(d.mood), esc(d.tags), dayPoints(d, settings),
          esc([ex.worship && "敬拜", ex.memorize && "背誦", ex.intercede && "代禱", ex.kindness && "善事", ex.rest && "安息"].filter(Boolean).join("；")),
          esc(Object.values(ex.custom ?? {}).filter((c) => c.done).map((c) => `${c.name}${c.value ? `:${c.value}` : ""}`).join("；")),
        ].join(","));
      }
      return "﻿" + rows.join("\n");
    }
    const lines: string[] = [`# 個人靈修記錄（${exportRange.from} 至 ${exportRange.to}）`, ""];
    if (exportInclude.stats) {
      const r = reviewSummary(exportRange.from, exportRange.to);
      lines.push(`## 統計摘要`, `- 靈修日子：${r.active} 日`, `- 點數：${r.pts}`, `- 感恩：${r.gratitudes.length} 件`, `- 蒙應允：${r.answered.length} 項`, "");
    }
    for (const d of exportDays) {
      lines.push(`## ${d.date}（${coreCount(d)}/5，${dayPoints(d, settings)} 點）`);
      if (exportInclude.tasks) lines.push(`- 早禱 ${d.morningDone ? `✓ ${d.morningAt}` : "—"}｜讀經 ${d.readingDone ? `✓ ${d.readingRef}` : "—"}｜午禱 ${d.middayDone ? "✓" : "—"}｜晚禱 ${d.eveningDone ? "✓" : "—"}`);
      if (exportInclude.prayer && d.morningNote) lines.push(`- 早禱筆記：${d.morningNote}`);
      if (exportInclude.journal && d.soapS) lines.push(`- S 經文：${d.soapS}`);
      if (exportInclude.journal && d.soapO) lines.push(`- O 觀察：${d.soapO}`);
      if (exportInclude.journal && d.soapA) lines.push(`- A 應用：${d.soapA}`);
      if (exportInclude.journal && d.soapP) lines.push(`- P 禱告：${d.soapP}`);
      if (exportInclude.journal && d.journal) lines.push(`- 札記：${d.journal}`);
      if (exportInclude.prayer && d.middayNote) lines.push(`- 午禱筆記：${d.middayNote}`);
      if (exportInclude.prayer && d.eveningNote) lines.push(`- 晚禱省察：${d.eveningNote}`);
      if (exportInclude.gratitude && d.gratitude.trim()) lines.push(`- 感恩：${d.gratitude.trim()}${d.gratitudeCategory ? `（${d.gratitudeCategory}）` : ""}`);
      if (d.mood || d.tags) lines.push(`- 心情：${d.mood || "—"}｜標籤：${d.tags || "—"}`);
      const ex = parseExtras(d);
      const cust = Object.values(ex.custom ?? {}).filter((c) => c.done);
      if (cust.length) lines.push(`- 自訂任務：${cust.map((c) => `${c.name}${c.value ? `（${c.value}）` : ""}`).join("、")}`);
      lines.push("");
    }
    if (exportInclude.prayer && rangePrayers.length) {
      lines.push("## 代禱與蒙應允");
      for (const p of rangePrayers) lines.push(`- ${p.status === "answered" ? "🌟" : "🙏"} ${p.title}（${p.category}・${p.visibility === "shareable" ? "可分享" : "私人"}・已代禱 ${p.prayCount} 次）${p.note ? ` 筆記：${p.note}` : ""}${p.testimony ? ` 見證：${p.testimony}` : ""}`);
    }
    if (settings.customTasks.length) {
      lines.push("", "## 自訂任務定義");
      for (const task of settings.customTasks) lines.push(`- ${task.name}（${task.dimension}，+${task.points}，${task.schedule}）`);
    }
    return lines.join("\n");
  };
  const doExport = (format: "csv" | "json" | "md") => {
    const name = format === "json" ? `個人靈修-完整備份-${today}.json` : `個人靈修-${exportRange.from}-至-${exportRange.to}.${format}`;
    download(name, buildExport(format), format === "json" ? "application/json" : format === "csv" ? "text/csv;charset=utf-8" : "text/markdown;charset=utf-8");
    toast(`匯出完成：${name}`);
  };

  const [memoIdx, setMemoIdx] = useState(0);
  const [memoReveal, setMemoReveal] = useState(false);
  const [copybookSize, setCopybookSize] = useState<"adult" | "youth" | "elder">("adult");
  const [noteForm, setNoteForm] = useState({ kind: "worship" as "worship" | "group", title: "", ref: "", body: "", application: "", prayer: "" });
  const [gracePick, setGracePick] = useState<Day | null>(null);
  const [taskForm, setTaskForm] = useState<CustomTask | null>(null);
  const blankTask = (): CustomTask => ({
    id: `ct-${Date.now()}`, name: "", desc: "", icon: "✦", color: "#f5c518", dimension: "禱告",
    points: 10, required: false, reminder: "", popup: false, schedule: "daily", weekdays: [0],
    monthDay: 1, startDate: today, endDate: "", recordType: "check", archived: false, paused: false,
    sort: settings.customTasks.length,
  });
  const saveCustomTasks = (list: CustomTask[]) => updateSettings({ customTasks: list });

  const renderPanelContent = () => {
    if (panel === "notifs") {
      const unread = notifs.filter((n) => !n.read).length;
      return (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button type="button" className={btnGhost} aria-label={t("markAllRead")} onClick={() => { const next = notifs.map((n) => ({ ...n, read: true })); setNotifs(next); saveJson("devotion-notifs", next); }}>{t("markAllRead")}（{unread}）</button>
            <button type="button" className={btnGhost} aria-label={t("clearAll")} onClick={() => { setNotifs([]); saveJson("devotion-notifs", []); }}>{t("clearAll")}</button>
          </div>
          {notifs.length === 0 && <p className="text-[var(--dim)]">{t("noNotif")}</p>}
          {notifs.map((n) => (
            <button key={n.id} type="button" aria-label={`提示 ${n.title}`}
              className={`block w-full rounded-2xl border p-3 text-left ${n.read ? "border-[var(--border)] opacity-70" : "border-[var(--accent)] bg-[var(--surface2)]"}`}
              onClick={() => {
                const next = notifs.map((x) => x.id === n.id ? { ...x, read: true } : x);
                setNotifs(next); saveJson("devotion-notifs", next);
                setPanel(null); setTab((n.tab as typeof tab) || "today");
              }}>
              <span className="font-black">{n.title}</span>
              <span className="block whitespace-pre-line text-sm text-[var(--dim)]">{n.body}</span>
              <span className="text-xs text-[var(--dim)]">{n.date}</span>
            </button>
          ))}
          <p className="text-sm text-[var(--dim)]">{t("privacyNote")}</p>
        </div>
      );
    }
    if (panel === "export") {
      const shortcuts: [string, string, string][] = [
        ["本週", weekStart, today], ["本月", `${today.slice(0, 8)}01`, today],
        ["最近 30 日", addDays(today, -29), today], ["今年", `${today.slice(0, 4)}-01-01`, today],
      ];
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {shortcuts.map(([label, from, to]) => (
              <button key={label} type="button" className={chip(exportRange.from === from && exportRange.to === to)}
                aria-label={`匯出範圍 ${label}`} onClick={() => setExportRange({ from, to })}>{label}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" aria-label="匯出開始日期" className={inputCls + " w-auto"} value={exportRange.from}
              onChange={(e) => setExportRange({ ...exportRange, from: e.target.value })} />
            <span>至</span>
            <input type="date" aria-label="匯出結束日期" className={inputCls + " w-auto"} value={exportRange.to}
              onChange={(e) => setExportRange({ ...exportRange, to: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="匯出內容">
            {([["tasks", "任務完成"], ["journal", "靈修札記"], ["gratitude", "感恩"], ["prayer", "禱告代禱"], ["stats", "統計摘要"]] as const).map(([key, label]) => (
              <button key={key} type="button" className={chip(exportInclude[key])} aria-pressed={exportInclude[key]}
                aria-label={`匯出包括 ${label}`} onClick={() => setExportInclude({ ...exportInclude, [key]: !exportInclude[key] })}>
                {exportInclude[key] ? "✓ " : ""}{label}
              </button>
            ))}
          </div>
          <p className="rounded-xl bg-[var(--surface2)] p-3 font-bold">
            預覽（CSV／Markdown）：{exportRange.from} 至 {exportRange.to}，共 {exportDays.length} 日記錄、
            {exportDays.filter((d) => d.journal.trim() || d.soapA.trim()).length} 篇札記、
            {exportDays.filter((d) => d.gratitude.trim()).length} 件感恩。
            JSON 係完整備份（全部 {days.length} 日、{prayers.length} 項代禱），唔受範圍限制，方便還原。
          </p>
          <p className="text-sm font-bold text-[var(--coral)]">⚠️ 匯出檔案包含私人札記同禱告筆記，請妥善保管，唔好隨便分享。</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGold} aria-label="匯出 CSV" onClick={() => doExport("csv")}>CSV</button>
            <button type="button" className={btnGold} aria-label="匯出 JSON 完整備份" onClick={() => doExport("json")}>JSON（完整備份）</button>
            <button type="button" className={btnGold} aria-label="匯出 Markdown" onClick={() => doExport("md")}>Markdown</button>
            <button type="button" className={btnGhost} aria-label="列印友善版面"
              onClick={() => setPrintView(buildExport("md"))}>列印版面（另存 PDF）</button>
          </div>
          {isOwner && (
          <label className="block">
            <span className="mb-1 block font-bold">{t("importBackup")}</span>
            <input type="file" accept="application/json" aria-label={t("importBackup")} className={inputCls}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const parsed = JSON.parse(await file.text()) as { days?: Day[]; prayers?: Prayer[]; memorize?: Memo[]; notes?: Note[]; settingsJson?: string };
                  if (!Array.isArray(parsed.days) || parsed.days.some((d) => typeof d?.date !== "string")) throw new Error("bad");
                  e.target.value = "";
                  setConfirm({
                    title: "還原備份？", body: `將以備份取代你現有嘅記錄（${parsed.days.length} 日、${parsed.prayers?.length ?? 0} 項代禱、${parsed.memorize?.length ?? 0} 張背誦卡、${parsed.notes?.length ?? 0} 篇筆記）；群組成員嘅記錄唔受影響。建議先匯出 JSON 完整備份現有資料。`,
                    confirmLabel: "還原",
                    onConfirm: async () => {
                      await api.importData({
                        days: parsed.days ?? [],
                        prayers: (parsed.prayers ?? []).map(({ id: _id, ...rest }) => rest),
                        memorize: (parsed.memorize ?? []).map(({ id: _id, ...rest }) => rest),
                        notes: (parsed.notes ?? []).map(({ id: _id, ...rest }) => rest),
                        settingsJson: parsed.settingsJson ?? "{}",
                      });
                      settingsSynced.current = ""; invalidate(); toast("備份已還原");
                    },
                  });
                } catch { toast("匯入失敗：檔案唔係呢個 App 嘅 JSON 備份"); }
              }} />
          </label>
          )}
        </div>
      );
    }
    if (panel === "memorize") {
      const due = memos.filter((m) => m.dueDate <= today);
      const current = memos[memoIdx % Math.max(1, memos.length)];
      const masked = current ? current.text.split("").map((ch, i) => /[，。；：、！？「」]/.test(ch) ? ch : i % 3 === 2 ? "＿" : ch).join("") : "";
      return (
        <div className="space-y-3">
          <p className="text-[var(--dim)]">到期重溫 {due.length} 張・全部 {memos.length} 張。記得就拉長間隔，未記得就聽日再溫。</p>
          {current ? (
            <div className="rounded-2xl border border-[var(--accent)] bg-[var(--surface2)] p-4 text-center">
              <p className="font-black text-[var(--accent)]">{current.ref}</p>
              <p className="mt-2 font-serif-tc text-2xl font-bold leading-relaxed">{memoReveal ? current.text : masked}</p>
              <p className="mt-1 text-sm text-[var(--dim)]">熟練度 Lv.{current.level}・下次重溫 {current.dueDate}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button type="button" className={btnGhost} aria-label={memoReveal ? t("hideWords") : t("reveal")} onClick={() => setMemoReveal(!memoReveal)}>{memoReveal ? t("hideWords") : t("reveal")}</button>
                <button type="button" className={btnGhost} aria-label="朗讀金句" onClick={() => speakNow(current.text)}>{t("readAloud")}</button>
                <button type="button" className={btnGold} aria-label={t("remember")}
                  onClick={async () => {
                    const level = current.level + 1;
                    const gap = [1, 3, 7, 14, 30][Math.min(level, 4)] ?? 30;
                    await api.updateMemorize({ ...current, level, dueDate: addDays(today, gap) });
                    setMemoReveal(false); setMemoIdx(memoIdx + 1); invalidate(); toast(`記得！${gap} 日後再溫`);
                  }}>{t("remember")}</button>
                <button type="button" className={btnGhost} aria-label={t("notYet")}
                  onClick={async () => {
                    await api.updateMemorize({ ...current, level: 0, dueDate: addDays(today, 1) });
                    setMemoReveal(false); setMemoIdx(memoIdx + 1); invalidate(); toast("唔緊要，聽日再溫");
                  }}>{t("notYet")}</button>
                <button type="button" className={btnGhost} aria-label="下一張金句" onClick={() => { setMemoReveal(false); setMemoIdx(memoIdx + 1); }}>下一張</button>
              </div>
            </div>
          ) : <p className="text-[var(--dim)]">未有背誦卡。喺狀態頁撳「{t("addToMemorize")}」加入今日經文。</p>}
          <ul className="space-y-1">
            {memos.map((m) => (
              <li key={m.id} className="flex items-center gap-2 rounded-xl bg-[var(--surface2)] px-3 py-2">
                <span className="flex-1"><strong>{m.ref}</strong> <span className="text-sm text-[var(--dim)]">Lv.{m.level}・{m.dueDate}</span></span>
                <button type="button" aria-label={`刪除背誦卡 ${m.ref}`} className="p-2 text-[var(--dim)]"
                  onClick={() => setConfirm({ title: "刪除背誦卡？", body: m.ref, confirmLabel: t("delete"), onConfirm: async () => { await api.deleteMemorize({ id: m.id }); invalidate(); } })}>
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    if (panel === "templates") {
      return (
        <div className="space-y-3">
          {PRAYER_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
              <p className="font-black">{tpl.name}</p>
              <p className="mt-1 leading-relaxed text-[var(--dim)]">{tpl.body}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {([["morningNote", "套用到早禱"], ["middayNote", "套用到午禱"], ["eveningNote", "套用到晚禱"]] as const).map(([field, label]) => (
                  <button key={field} type="button" className={chip(false)} aria-label={`${label} ${tpl.name}`}
                    onClick={() => { saveDraft({ ...draft, [field]: (draft[field] ? draft[field] + "\n" : "") + tpl.body }, "已套用範本"); setPanel(null); setTab("today"); }}>{label}</button>
                ))}
                <button type="button" className={chip(false)} aria-label={`朗讀${tpl.name}範本`} onClick={() => speakNow(tpl.body)}>{t("readAloud")}</button>
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (panel === "copybook") {
      const cbVerse = mlVerse ?? verse;
      const chars = cbVerse.text.replace(/[，。；：、！？「」\s]/g, "").split("");
      const boxSize = copybookSize === "elder" ? "h-20 w-20 text-4xl" : copybookSize === "youth" ? "h-16 w-16 text-3xl" : "h-12 w-12 text-2xl";
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="字帖版本">
            {([["adult", "成人版"], ["youth", "青少年版"], ["elder", "長者大字版"]] as const).map(([key, label]) => (
              <button key={key} type="button" className={chip(copybookSize === key)} aria-pressed={copybookSize === key}
                aria-label={label} onClick={() => setCopybookSize(key)}>{label}</button>
            ))}
            <button type="button" className={btnGhost} aria-label="一頁靈修紙列印版"
              onClick={() => setPrintView(`# 一頁靈修紙 ${today}\n\n## 今日經文（晨光《每日一節》）\n「${cbVerse.text}」（${cbVerse.ref}，和合本 1919）\n\n## 早禱（ACTS）\n敬拜：\n認罪：\n感恩：\n祈求：\n\n## 讀經 SOAP\n經文範圍：${draft.readingRef}\nS 經文：\nO 觀察：\nA 應用：\nP 禱告：\n\n## 今日感恩\n${draft.gratitude}\n\n## 晚禱省察\n今日邊度感受到神同在？\n邊度要認罪？\n為邊啲事感恩？\n明日交託：`)}>
              一頁靈修紙
            </button>
          </div>
          <div className="print-sheet rounded-2xl bg-white p-4 text-black">
            <p className="mb-1 text-center font-serif-tc text-xl font-black">經文字帖・{cbVerse.ref}</p>
            <p className="mb-3 text-center">{cbVerse.text}（和合本 1919）</p>
            <div className="flex flex-wrap gap-1">
              {chars.map((ch, i) => (
                <span key={i} className={`flex ${boxSize} items-center justify-center border border-dashed border-gray-400 font-serif-tc text-gray-300`}>{ch}</span>
              ))}
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={`b${i}`} className={`flex ${boxSize} items-center justify-center border border-dashed border-gray-400`} />
              ))}
            </div>
            <p className="mt-3 text-sm text-gray-600">描寫後，喺空格默寫一次。</p>
            <button type="button" className={btnGold + " mt-2"} aria-label="下載字帖 PDF"
              onClick={() => {
                const cell = copybookSize === "elder" ? 150 : copybookSize === "youth" ? 120 : 96;
                const cols = 8;
                const all = [...chars, ...Array.from({ length: 8 }, () => "")];
                const rows = Math.ceil(all.length / cols);
                const canvas = document.createElement("canvas");
                canvas.width = cols * cell + 80; canvas.height = rows * cell + 260;
                const ctx = canvas.getContext("2d");
                if (!ctx) { toast("PDF 生成失敗，請再試"); return; }
                ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = "#000000"; ctx.textAlign = "center";
                ctx.font = "700 44px 'Noto Serif TC', serif";
                ctx.fillText(`經文字帖・${cbVerse.ref}`, canvas.width / 2, 70);
                ctx.font = "400 32px 'Noto Serif TC', serif";
                ctx.fillText(cbVerse.text.slice(0, 34), canvas.width / 2, 125);
                all.forEach((ch, i) => {
                  const x = 40 + (i % cols) * cell; const y = 170 + Math.floor(i / cols) * cell;
                  ctx.strokeStyle = "#999999"; ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
                  ctx.strokeRect(x, y, cell - 8, cell - 8);
                  if (ch) { ctx.fillStyle = "#cccccc"; ctx.font = `${Math.round(cell * 0.55)}px 'Noto Serif TC', serif`; ctx.fillText(ch, x + (cell - 8) / 2, y + cell * 0.72); }
                });
                const blob = canvasToPdfBlob(canvas);
                if (blob) { downloadBlob(blob, `經文字帖-${today}.pdf`); toast("字帖 PDF 已下載"); }
                else toast("PDF 生成失敗，請再試");
              }}>下載字帖 PDF</button>
          </div>
        </div>
      );
    }
    if (panel === "biblemap") {
      const read = new Set(settings.booksRead);
      return (
        <div className="space-y-3">
          <p className="font-bold">已讀完 {read.size} / 66 卷（{Math.round((read.size / 66) * 100)}%）</p>
          <p className="text-sm text-[var(--dim)]">🌅 晨光《365日讀經之旅》第 {Math.min(Math.max(plan365DayNum, 1), 365)} / 365 日・已完成 {plan365DoneDays} 日{plan365Today ? `・今日 ${plan365Today.label}` : ""}；完成每日 365 讀經會自動同步呢度嘅書卷。
            {speedChapter && <> 🎧《聖經速讀》今日 {speedChapter.book} {speedChapter.chapter} <a className="font-bold text-[var(--accent)] underline" href={speedReadUrl} target="_blank" rel="noreferrer" aria-label="去晨光聖經速讀影片">晨光頻道 ↗</a></>}</p>
          <div className="h-3 overflow-hidden rounded-full bg-[var(--surface2)]">
            <div className="h-full bg-[var(--accent)]" style={{ width: `${(read.size / 66) * 100}%` }} />
          </div>
          {(["old", "new"] as const).map((testament) => (
            <div key={testament}>
              <p className="mb-2 font-black">{testament === "old" ? "舊約（39 卷）" : "新約（27 卷）"}</p>
              <div className="flex flex-wrap gap-1.5">
                {BIBLE_BOOKS.filter((b) => b.testament === testament).map((b) => (
                  <button key={b.name} type="button" className={chip(read.has(b.name))} aria-pressed={read.has(b.name)}
                    aria-label={`${b.name} ${b.chapters}章 ${read.has(b.name) ? "已讀完" : "未讀完"}`}
                    onClick={() => {
                      const next = read.has(b.name) ? settings.booksRead.filter((x) => x !== b.name) : [...settings.booksRead, b.name];
                      updateSettings({ booksRead: next });
                    }}>{read.has(b.name) ? "✓ " : ""}{b.name}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (panel === "challenges") {
      const defs = [
        { id: "c7", name: "7 日入門", days: 7, desc: "每日完成核心五項其中 3 項就計" },
        { id: "c21", name: "21 日習慣", days: 21, desc: "養成每日靈修習慣，漏咗可補做" },
        { id: "c40", name: "40 日更新", days: 40, desc: "四十日專心親近神，恩典補做日唔扣分" },
      ];
      return (
        <div className="space-y-3">
          {defs.map((c) => {
            const active = settings.challenge?.id === c.id;
            const doneDays = active ? days.filter((d) => d.date >= settings.challenge!.start && coreCount(d) >= 3).length : 0;
            return (
              <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                <p className="font-black">{c.name}</p>
                <p className="text-sm text-[var(--dim)]">{c.desc}</p>
                {active && (
                  <>
                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--surface)]">
                      <div className="h-full bg-[var(--accent)]" style={{ width: `${Math.min(100, (doneDays / c.days) * 100)}%` }} />
                    </div>
                    <p className="mt-1 text-sm font-bold">已完成 {doneDays} / {c.days} 日（由 {settings.challenge!.start} 起，補做過去日子都計）</p>
                  </>
                )}
                <button type="button" className={(active ? btnGhost : btnGold) + " mt-2"} aria-label={`${active ? "結束" : "開始"} ${c.name}`}
                  onClick={() => updateSettings({ challenge: active ? null : { id: c.id, start: today } })}>
                  {active ? "結束挑戰" : "開始挑戰"}
                </button>
              </div>
            );
          })}
          <p className="text-sm text-[var(--dim)]">節期計劃（將臨期、預苦期、復活節、聖誕）列入路線圖第 4 批，教會曆自動派發未接通，唔扮已完成。</p>
        </div>
      );
    }
    if (panel === "grace") {
      const withGratitude = days.filter((d) => d.gratitude.trim() && d.date !== today);
      const sameDay = withGratitude.filter((d) => d.date.slice(5) === today.slice(5));
      const pick = gracePick ?? sameDay[0] ?? withGratitude[withGratitude.length - 1];
      return (
        <div className="space-y-3">
          {pick ? (
            <div className="rounded-2xl border border-[var(--accent)] bg-[var(--surface2)] p-4">
              <p className="text-sm font-bold text-[var(--accent)]">舊日感恩・{pick.date}{sameDay.length ? "（同日舊記錄）" : ""}</p>
              <p className={`mt-1 font-serif-tc text-xl font-bold ${privacyClass}`}>💛 {pick.gratitude}</p>
              {pick.journal && <p className={`mt-2 text-[var(--dim)] ${privacyClass}`}>{pick.journal}</p>}
            </div>
          ) : <p className="text-[var(--dim)]">未有舊日感恩記錄。今日寫低第一件，他日回顧會好感恩。</p>}
          <button type="button" className={btnGold} aria-label="隨機舊日感恩"
            onClick={() => { if (withGratitude.length) setGracePick(withGratitude[Math.floor(Math.random() * withGratitude.length)] ?? null); }}>
            隨機抽一件舊日感恩
          </button>
          <div>
            <p className="mb-1 font-black">🌟 蒙應允禱告紀念清單</p>
            {prayers.filter((p) => p.status === "answered").map((p) => (
              <p key={p.id} className="mt-1">✓ {p.title}{p.testimony ? `——${p.testimony}` : ""} <span className="text-[var(--dim)]">（{p.answeredDate}）</span></p>
            ))}
            {prayers.every((p) => p.status !== "answered") && <p className="text-[var(--dim)]">未有蒙應允記錄，繼續恆切禱告。</p>}
          </div>
          <button type="button" className={btnGhost} aria-label="匯出每週感恩牆文字"
            onClick={() => download(`感恩牆-${today}.md`, sharePackText(), "text/markdown;charset=utf-8")}>
            <Download size={16} className="mr-1 inline" />每週感恩牆文字匯出
          </button>
        </div>
      );
    }
    if (panel === "notes") {
      return (
        <div className="space-y-3">
          <div className="flex gap-2" role="group" aria-label="筆記類型">
            {([["worship", "主日崇拜"], ["group", "小組查經"]] as const).map(([key, label]) => (
              <button key={key} type="button" className={chip(noteForm.kind === key)} aria-pressed={noteForm.kind === key}
                aria-label={label} onClick={() => setNoteForm({ ...noteForm, kind: key })}>{label}</button>
            ))}
          </div>
          <input aria-label="講題" className={inputCls} placeholder="講題／主題" value={noteForm.title}
            onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} />
          <input aria-label="經文" className={inputCls} placeholder="經文出處" value={noteForm.ref}
            onChange={(e) => setNoteForm({ ...noteForm, ref: e.target.value })} />
          <textarea aria-label="重點筆記" className={inputCls} rows={3} placeholder="重點筆記" value={noteForm.body}
            onChange={(e) => setNoteForm({ ...noteForm, body: e.target.value })} />
          <textarea aria-label="應用" className={inputCls} rows={2} placeholder="應用：我點樣行出嚟？" value={noteForm.application}
            onChange={(e) => setNoteForm({ ...noteForm, application: e.target.value })} />
          <textarea aria-label="代禱" className={inputCls} rows={2} placeholder="代禱事項" value={noteForm.prayer}
            onChange={(e) => setNoteForm({ ...noteForm, prayer: e.target.value })} />
          <button type="button" className={btnGold} aria-label="保存筆記"
            onClick={async () => {
              if (!noteForm.title.trim() && !noteForm.body.trim()) { toast("先寫講題或重點"); return; }
              await api.addNote({ ...noteForm, date: today });
              setNoteForm({ kind: noteForm.kind, title: "", ref: "", body: "", application: "", prayer: "" });
              invalidate(); toast(t("saved"));
            }}>{t("save")}</button>
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                <p className="font-black">{n.kind === "worship" ? "⛪" : "👥"} {n.title || "（無題）"} <span className="text-sm font-normal text-[var(--dim)]">{n.date}・{n.ref}</span></p>
                {n.body && <p className={`mt-1 whitespace-pre-line ${privacyClass}`}>{n.body}</p>}
                {n.application && <p className="mt-1 text-[var(--dim)]">應用：{n.application}</p>}
                {n.prayer && <p className="mt-1 text-[var(--dim)]">代禱：{n.prayer}</p>}
                <button type="button" className="mt-1 p-1 text-[var(--dim)]" aria-label={`刪除筆記 ${n.title}`}
                  onClick={() => setConfirm({ title: "刪除筆記？", body: n.title, confirmLabel: t("delete"), onConfirm: async () => { await api.deleteNote({ id: n.id }); invalidate(); } })}>
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    if (panel === "sharepack") {
      return (
        <div className="space-y-3">
          <pre className={`whitespace-pre-wrap rounded-2xl bg-[var(--surface2)] p-4 font-sans leading-relaxed ${privacyClass}`}>{sharePackText()}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGold} aria-label="複製分享包"
              onClick={() => setSharePreview({ title: "分享前預覽・本週感恩分享包", text: sharePackText(), warning: "只包括標記「可分享」嘅感恩同蒙應允禱告。確認內容先複製去群組。", confirmLabel: "確認複製", onConfirm: () => void copyText(sharePackText()).then((ok) => toast(ok ? t("copied") : "複製失敗")) })}>
              <Copy size={16} className="mr-1 inline" />{t("copyText")}
            </button>
            <button type="button" className={btnGhost} aria-label="複製小組挑戰進度"
              onClick={() => void copyText(`【小組靈修互報】本週我靈修咗 ${reviewSummary(weekStart, today).active} 日，今日完成 ${coreCount(todayDay)}/5。大家一齊加油，唔排名、互相鼓勵 🙏`).then((ok) => toast(ok ? t("copied") : "複製失敗"))}>
              小組挑戰互報文字
            </button>
          </div>
          <p className="text-sm text-[var(--dim)]">只包括標記「可分享」嘅感恩事項同蒙應允禱告，私人記錄唔會入分享包。文字由你自己貼去群組，唔會自動對外發送。</p>
        </div>
      );
    }
    if (panel === "badges") {
      return (
        <div className="grid grid-cols-2 gap-2">
          {DIMENSIONS.flatMap((dim) => MILESTONES[dim].map((m) => {
            const got = dims[dim] >= m.count;
            return (
              <div key={`${dim}-${m.name}`} className={`rounded-2xl border p-3 text-center ${got ? "border-[var(--accent)] bg-[var(--surface2)]" : "border-[var(--border)] opacity-55"}`}>
                <Trophy size={28} className="mx-auto text-[var(--accent)]" />
                <p className="font-black">{m.name}</p>
                <p className="text-sm text-[var(--dim)]">{dim}系・{m.count} 次{got ? "・已獲得" : ""}</p>
              </div>
            );
          }))}
        </div>
      );
    }
    if (panel === "links") {
      return (
        <div className="space-y-3">
          <p className="text-[var(--dim)]">本 App 係晨光傳播附屬產品。晨光網站同 YouTube 連結已預設官方公開入口，管理員可改；只接受 http(s) 網址。</p>
          {([["morningLight", "晨光網站連結"], ["speedRead", "晨光《聖經速讀》影片／播放清單連結"], ["worship", "敬拜歌單連結"], ["night", "夜安睡前靈修連結"]] as const).map(([key, label]) => (
            <label key={key} className="block">
              <span className="mb-1 block font-bold">{label}</span>
              <input aria-label={label} className={inputCls} placeholder="https://…" inputMode="url"
                defaultValue={settings.links[key]}
                onBlur={(e) => updateSettings({ links: { ...settings.links, [key]: e.target.value.trim() } })} />
            </label>
          ))}
        </div>
      );
    }
    if (panel === "roadmap") {
      return (
        <div className="space-y-3">
          <p className="text-[var(--dim)]">按你拍板嘅推薦次序。未接通功能唔顯示假掣，逐批做實先推出。</p>
          {ROADMAP.map((r) => (
            <div key={r.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
              <p className="font-black text-[var(--accent)]">{r.title}</p>
              <p className="mt-1">{r.value}</p>
              <p className="mt-1 text-sm text-[var(--dim)]">{r.decision}</p>
            </div>
          ))}
        </div>
      );
    }
    if (panel === "custom") return renderCustomManager();
    if (panel === "settings") return renderSettings();
    return null;
  };

  const renderCustomManager = () => {
    const list = [...settings.customTasks].sort((a, b) => a.sort - b.sort);
    const move = (idx: number, dir: number) => {
      const next = [...list];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return;
      const tmp = next[idx]!; next[idx] = next[j]!; next[j] = tmp;
      saveCustomTasks(next.map((x, i) => ({ ...x, sort: i })));
    };
    return (
      <div className="space-y-4">
        <div>
          <p className="mb-2 font-black">{t("templateLibrary")}（一撳加入再改）</p>
          <div className="flex flex-wrap gap-2">
            {TASK_TEMPLATES.map((tpl) => (
              <button key={tpl.name} type="button" className={chip(false)} aria-label={`加入範本 ${tpl.name}`}
                onClick={() => {
                  if (settings.customTasks.some((x) => x.name === tpl.name && !x.archived)) { toast(`「${tpl.name}」已經加入咗`); return; }
                  const task: CustomTask = {
                    ...blankTask(), name: tpl.name, desc: tpl.desc, dimension: tpl.dimension,
                    points: tpl.points, recordType: tpl.recordType as CustomTask["recordType"],
                    schedule: tpl.schedule as CustomTask["schedule"],
                    weekdays: tpl.name === "主日崇拜" ? [0] : [3],
                  };
                  saveCustomTasks([...settings.customTasks, task]);
                  toast(`已加入「${tpl.name}」`);
                }}>＋{tpl.name}</button>
            ))}
          </div>
        </div>
        <button type="button" className={btnGold} aria-label={t("addCustom")} onClick={() => setTaskForm(blankTask())}>
          <Plus size={16} className="mr-1 inline" />{t("addCustom")}
        </button>
        {taskForm && (
          <form className="space-y-2 rounded-2xl border border-[var(--accent)] bg-[var(--surface2)] p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskForm.name.trim()) { toast("先寫任務名稱"); return; }
              if (taskForm.schedule === "weekly" && taskForm.weekdays.length === 0) { toast("每星期排程要揀最少一日"); return; }
              if (taskForm.endDate && taskForm.startDate && taskForm.endDate < taskForm.startDate) { toast("結束日期唔可以早過開始日期"); return; }
              if (taskForm.popup && !taskForm.reminder) { toast("開 pop-up 提醒要先填提醒時間"); return; }
              taskForm.points = Math.min(100, Math.max(0, taskForm.points || 0));
              const exists = settings.customTasks.some((x) => x.id === taskForm.id);
              saveCustomTasks(exists ? settings.customTasks.map((x) => x.id === taskForm.id ? taskForm : x) : [...settings.customTasks, taskForm]);
              setTaskForm(null); toast(t("saved"));
            }}>
            <input aria-label="任務名稱" className={inputCls} placeholder="任務名稱" value={taskForm.name}
              onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })} />
            <input aria-label="任務說明" className={inputCls} placeholder="說明" value={taskForm.desc}
              onChange={(e) => setTaskForm({ ...taskForm, desc: e.target.value })} />
            <div className="flex flex-wrap gap-2">
              <input aria-label="圖示" className={inputCls + " w-20"} placeholder="圖示" maxLength={2} value={taskForm.icon}
                onChange={(e) => setTaskForm({ ...taskForm, icon: e.target.value })} />
              <input type="color" aria-label="顏色" className="h-11 w-16 rounded-xl border border-[var(--border)] bg-[var(--surface)]" value={taskForm.color}
                onChange={(e) => setTaskForm({ ...taskForm, color: e.target.value })} />
              <select aria-label="所屬面向" className={inputCls + " w-auto"} value={taskForm.dimension}
                onChange={(e) => setTaskForm({ ...taskForm, dimension: e.target.value })}>
                {DIMENSIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <label className="flex items-center gap-1 font-bold">點數
                <input type="number" aria-label="點數" className={inputCls + " w-20"} min={0} max={100} value={taskForm.points}
                  onChange={(e) => setTaskForm({ ...taskForm, points: Number(e.target.value) || 0 })} />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <select aria-label="排程" className={inputCls + " w-auto"} value={taskForm.schedule}
                onChange={(e) => setTaskForm({ ...taskForm, schedule: e.target.value as CustomTask["schedule"] })}>
                <option value="daily">每日</option><option value="weekly">每星期指定日子</option>
                <option value="monthly">每月指定日</option><option value="once">一次性</option>
                <option value="challenge">挑戰期間每日</option>
              </select>
              <select aria-label="記錄方式" className={inputCls + " w-auto"} value={taskForm.recordType}
                onChange={(e) => setTaskForm({ ...taskForm, recordType: e.target.value as CustomTask["recordType"] })}>
                <option value="check">只勾選</option><option value="text">寫文字筆記</option>
                <option value="number">數字</option><option value="minutes">時長分鐘</option><option value="count">次數</option>
              </select>
            </div>
            {taskForm.schedule === "weekly" && (
              <div className="flex flex-wrap gap-1" role="group" aria-label="星期日子">
                {["日", "一", "二", "三", "四", "五", "六"].map((w, i) => (
                  <button key={w} type="button" className={chip(taskForm.weekdays.includes(i))} aria-pressed={taskForm.weekdays.includes(i)}
                    aria-label={`星期${w}`}
                    onClick={() => setTaskForm({ ...taskForm, weekdays: taskForm.weekdays.includes(i) ? taskForm.weekdays.filter((x) => x !== i) : [...taskForm.weekdays, i] })}>
                    {w}
                  </button>
                ))}
              </div>
            )}
            {taskForm.schedule === "monthly" && (
              <label className="flex items-center gap-2 font-bold">每月
                <input type="number" aria-label="每月指定日" className={inputCls + " w-20"} min={1} max={31} value={taskForm.monthDay}
                  onChange={(e) => setTaskForm({ ...taskForm, monthDay: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })} />日
              </label>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="font-bold">開始 <input type="date" aria-label="開始日期" className={inputCls + " w-auto"} value={taskForm.startDate}
                onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })} /></label>
              <label className="font-bold">結束 <input type="date" aria-label="結束日期" className={inputCls + " w-auto"} value={taskForm.endDate}
                onChange={(e) => setTaskForm({ ...taskForm, endDate: e.target.value })} /></label>
              <label className="font-bold">提醒 <input type="time" aria-label="提醒時間" className={inputCls + " w-auto"} value={taskForm.reminder}
                onChange={(e) => setTaskForm({ ...taskForm, reminder: e.target.value })} /></label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={chip(taskForm.required)} aria-pressed={taskForm.required} aria-label="是否必做"
                onClick={() => setTaskForm({ ...taskForm, required: !taskForm.required })}>{taskForm.required ? "✓ " : ""}必做</button>
              <button type="button" className={chip(taskForm.popup)} aria-pressed={taskForm.popup} aria-label="pop-up 提醒開關"
                onClick={() => setTaskForm({ ...taskForm, popup: !taskForm.popup })}>{taskForm.popup ? "✓ " : ""}pop-up 提醒</button>
              <button type="submit" className={btnGold} aria-label="保存自訂任務">{t("save")}</button>
              <button type="button" className={btnGhost} aria-label={t("cancel")} onClick={() => setTaskForm(null)}>{t("cancel")}</button>
            </div>
          </form>
        )}
        <ul className="space-y-2">
          {list.map((task, idx) => (
            <li key={task.id} className={`rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3 ${task.archived ? "opacity-55" : ""}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl" style={{ color: task.color }}>{task.icon}</span>
                <span className="min-w-0 flex-1">
                  <strong>{task.name}</strong>
                  <span className="block text-sm text-[var(--dim)]">{task.dimension}・+{task.points}・{{ daily: "每日", weekly: "每星期", monthly: "每月", once: "一次性", challenge: "挑戰期間" }[task.schedule]}{task.archived ? "・已封存" : task.paused ? "・已暫停" : ""}</span>
                </span>
                <button type="button" className={chip(false)} aria-label={`上移 ${task.name}`} onClick={() => move(idx, -1)}>↑</button>
                <button type="button" className={chip(false)} aria-label={`下移 ${task.name}`} onClick={() => move(idx, 1)}>↓</button>
                <button type="button" className={chip(false)} aria-label={`編輯 ${task.name}`} onClick={() => setTaskForm(task)}>編輯</button>
                <button type="button" className={chip(false)} aria-label={`複製 ${task.name}`}
                  onClick={() => saveCustomTasks([...settings.customTasks, { ...task, id: `ct-${Date.now()}`, name: `${task.name}（副本）`, sort: settings.customTasks.length }])}>複製</button>
                <button type="button" className={chip(!!task.paused)} aria-label={`${task.paused ? "繼續" : "暫停"} ${task.name}`}
                  onClick={() => saveCustomTasks(settings.customTasks.map((x) => x.id === task.id ? { ...x, paused: !x.paused } : x))}>
                  {task.paused ? "已暫停・繼續" : "暫停"}
                </button>
                <button type="button" className={chip(task.archived)} aria-label={`${task.archived ? "取消封存" : "封存"} ${task.name}`}
                  onClick={() => saveCustomTasks(settings.customTasks.map((x) => x.id === task.id ? { ...x, archived: !x.archived } : x))}>
                  {task.archived ? "取消封存" : "封存"}
                </button>
                <button type="button" className="rounded-full p-2 text-[var(--dim)]" aria-label={`刪除 ${task.name}`}
                  onClick={() => setConfirm({
                    title: `刪除「${task.name}」？`,
                    body: "預設保留歷史完成記錄（點數同統計照計）。你亦可一併刪除歷史記錄。",
                    confirmLabel: "刪除任務（保留歷史）",
                    onConfirm: () => saveCustomTasks(settings.customTasks.filter((x) => x.id !== task.id)),
                    extraLabel: "連歷史一併刪除",
                    onExtra: async () => {
                      saveCustomTasks(settings.customTasks.filter((x) => x.id !== task.id));
                      for (const d of days) {
                        const ex = parseExtras(d);
                        if (ex.custom?.[task.id]) {
                          const custom = { ...ex.custom };
                          delete custom[task.id];
                          await api.saveDay({ ...d, extras: JSON.stringify({ ...ex, custom }) });
                        }
                      }
                      invalidate();
                    },
                  })}>
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="text-[var(--dim)]">未有自訂任務，喺範本庫一撳加入。</li>}
        </ul>
        <div className="rounded-2xl border border-[var(--border)] p-3">
          <p className="mb-2 font-black">核心五項設定（可改次序／點數／收起，唔可誤刪）</p>
          {settings.core.order.map((id, idx) => (
            <div key={id} className="mb-2 flex flex-wrap items-center gap-2">
              <span className="w-28 font-bold">{t(id)}</span>
              <button type="button" className={chip(false)} aria-label={`上移核心 ${t(id)}`}
                onClick={() => {
                  if (idx === 0) return;
                  const order = [...settings.core.order];
                  const tmp = order[idx]!; order[idx] = order[idx - 1]!; order[idx - 1] = tmp;
                  updateSettings({ core: { ...settings.core, order } });
                }}>↑</button>
              <button type="button" className={chip(false)} aria-label={`下移核心 ${t(id)}`}
                onClick={() => {
                  if (idx >= settings.core.order.length - 1) return;
                  const order = [...settings.core.order];
                  const tmp = order[idx]!; order[idx] = order[idx + 1]!; order[idx + 1] = tmp;
                  updateSettings({ core: { ...settings.core, order } });
                }}>↓</button>
              <label className="flex items-center gap-1 text-sm font-bold">點數
                <input type="number" aria-label={`${t(id)}點數`} className={inputCls + " w-20"} min={0} max={100}
                  defaultValue={settings.core.points[id] ?? 0}
                  onBlur={(e) => updateSettings({ core: { ...settings.core, points: { ...settings.core.points, [id]: Number(e.target.value) || 0 } } })} />
              </label>
              <button type="button" className={chip(settings.core.hidden.includes(id))} aria-label={`${settings.core.hidden.includes(id) ? "顯示" : "收起"} ${t(id)}`}
                onClick={() => updateSettings({ core: { ...settings.core, hidden: settings.core.hidden.includes(id) ? settings.core.hidden.filter((x) => x !== id) : [...settings.core.hidden, id] } })}>
                {settings.core.hidden.includes(id) ? "已收起" : "顯示中"}
              </button>
            </div>
          ))}
          <button type="button" className={btnGhost} aria-label={t("restoreCore")}
            onClick={() => updateSettings({ core: { order: [...CORE_IDS], points: { morning: 20, reading: 30, midday: 15, evening: 20, gratitude: 20 }, hidden: [] } })}>
            {t("restoreCore")}
          </button>
        </div>
      </div>
    );
  };

  const [pinForm, setPinForm] = useState("");
  const renderSettings = () => (
    <div className="space-y-4">
      <div>
        <p className="mb-2 font-black">模式</p>
        <div className="flex gap-2" role="group" aria-label="模式">
          <button type="button" className={chip(settings.mode === "general")} aria-pressed={settings.mode === "general"}
            aria-label={t("generalMode")} onClick={() => updateSettings({ mode: "general" })}>{t("generalMode")}（大字大掣）</button>
          <button type="button" className={chip(settings.mode === "advanced")} aria-pressed={settings.mode === "advanced"}
            aria-label={t("advancedMode")} onClick={() => updateSettings({ mode: "advanced" })}>{t("advancedMode")}（全部功能）</button>
        </div>
      </div>
      <div>
        <p className="mb-2 font-black">{t("language")}</p>
        <div className="flex gap-2" role="group" aria-label={t("language")}>
          {([["hant", "繁體中文"], ["hans", "简体中文"], ["en", "English"]] as [Lang, string][]).map(([key, label]) => (
            <button key={key} type="button" className={chip(lang === key)} aria-pressed={lang === key}
              aria-label={label} onClick={() => updateSettings({ lang: key })}>{label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 font-black">{t("theme")}／{t("fontSize")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(settings.theme === "dark")} aria-label={t("darkGold")} onClick={() => updateSettings({ theme: "dark" })}>{t("darkGold")}</button>
          <button type="button" className={chip(settings.theme === "light")} aria-label={t("lightCard")} onClick={() => updateSettings({ theme: "light" })}>{t("lightCard")}</button>
          {([["std", "標準"], ["large", "大"], ["xlarge", "特大"]] as const).map(([key, label]) => (
            <button key={key} type="button" className={chip(settings.font === key)} aria-pressed={settings.font === key}
              aria-label={`字體 ${label}`} onClick={() => updateSettings({ font: key })}>字{label}</button>
          ))}
          <button type="button" className={chip(settings.motion)} aria-pressed={settings.motion} aria-label={t("reduceMotion")}
            onClick={() => updateSettings({ motion: !settings.motion })}>{t("reduceMotion")}</button>
          <button type="button" className={chip(settings.contrast)} aria-pressed={settings.contrast} aria-label={t("highContrast")}
            onClick={() => updateSettings({ contrast: !settings.contrast })}>{t("highContrast")}</button>
        </div>
      </div>
      <div>
        <p className="mb-2 font-black">{t("reminderTimes")}</p>
        <div className="flex flex-wrap gap-3">
          {([["morning", t("morning")], ["midday", t("midday")], ["evening", t("evening")]] as const).map(([key, label]) => (
            <label key={key} className="font-bold">{label}
              <input type="time" aria-label={`${label}提醒時間`} className={inputCls + " ml-1 w-auto"} value={settings.reminders[key]}
                onChange={(e) => updateSettings({ reminders: { ...settings.reminders, [key]: e.target.value } })} />
            </label>
          ))}
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">只做 App 內提示，唔假裝已推播；熄 App 推送未接通（路線圖第 3 批）。</p>
      </div>
      <div>
        <p className="mb-2 font-black">提示開關</p>
        <div className="flex flex-wrap gap-2">
          {([["time", "時間提醒"], ["verse", "每日經文"], ["review", "回顧"], ["care", "關懷"], ["share", "分享"], ["system", "系統"]] as const).map(([key, label]) => (
            <button key={key} type="button" className={chip(settings.notif[key])} aria-pressed={settings.notif[key]}
              aria-label={`提示 ${label}`} onClick={() => updateSettings({ notif: { ...settings.notif, [key]: !settings.notif[key] } })}>
              {settings.notif[key] ? "✓ " : ""}{label}
            </button>
          ))}
          <button type="button" className={chip(settings.lowStim)} aria-pressed={settings.lowStim} aria-label={t("lowStim")}
            onClick={() => updateSettings({ lowStim: !settings.lowStim })}>{t("lowStim")}</button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="font-bold">{t("quietHours")}
            <input type="time" aria-label="安靜時段開始" className={inputCls + " ml-1 w-auto"} value={settings.quiet.start}
              onChange={(e) => updateSettings({ quiet: { ...settings.quiet, start: e.target.value } })} />
            –
            <input type="time" aria-label="安靜時段結束" className={inputCls + " ml-1 w-auto"} value={settings.quiet.end}
              onChange={(e) => updateSettings({ quiet: { ...settings.quiet, end: e.target.value } })} />
          </label>
          <label className="font-bold">勿擾時段
            <input type="time" aria-label="勿擾開始" className={inputCls + " ml-1 w-auto"} value={settings.dnd.start}
              onChange={(e) => updateSettings({ dnd: { ...settings.dnd, start: e.target.value } })} />
            –
            <input type="time" aria-label="勿擾結束" className={inputCls + " ml-1 w-auto"} value={settings.dnd.end}
              onChange={(e) => updateSettings({ dnd: { ...settings.dnd, end: e.target.value } })} />
          </label>
          <label className="font-bold">每日自動彈出上限
            <input type="number" aria-label="每日彈出上限" className={inputCls + " ml-1 w-20"} min={0} max={10} value={settings.dailyCap}
              onChange={(e) => updateSettings({ dailyCap: Math.max(0, Number(e.target.value) || 0) })} />
          </label>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="font-bold">{t("testNotif")}：</span>
          {([["時間提醒", "⏰ 早禱", "早晨，預備好用幾分鐘親近神未？"], ["每日一節", "📖 晨光《每日一節》", mlVerse ? `「${mlVerse.text}」（${mlVerse.ref}，和合本 1919）` : `今日出處 ${mlRefLabel(mlRefCode)}，經文暫時攞唔到`], ["回顧", `🌿 ${t("weeklyReview")}`, "回顧本週靈修同感恩。"], ["關懷", "🌅 歡迎回來", t("welcomeBack")], ["分享", "💛 感恩分享", "感恩寫好喇，要分享去群組嗎？"], ["系統", "📱 加入主畫面", "將 App 加入主畫面，每朝一撳就開到。"]] as const).map(([label, title, body]) => (
            <button key={label} type="button" className={chip(false)} aria-label={`測試提示 ${label}`}
              onClick={() => { setPanel(null); setPopup({ key: `test-${label}`, title, body, actions: [{ label: t("close"), run: () => setPopup(null) }] }); }}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-[var(--dim)]">
        提示狀態：{inQuiet(nowTime(), settings.quiet.start, settings.quiet.end) || inQuiet(nowTime(), settings.dnd.start, settings.dnd.end) ? "而家係安靜／勿擾時段，唔會彈出" : "而家唔係安靜時段"}
        ・今日已自動彈出 {Number(loadJson<Record<string, string>>("devotion-meta", {})[`popupCount-${today}`] ?? 0)} / {settings.dailyCap} 次
        {settings.lowStim ? "・低刺激模式開咗，只顯示鈴鐺數字" : ""}
        。寫緊札記或禱告計時期間，提示會延後，唔會遮住文字。
      </p>
      <div>
        <p className="mb-2 font-black">語音</p>
        <p className="text-sm text-[var(--dim)]">
          朗讀：{speechSupported() ? "呢個瀏覽器支援（優先廣東話 zh-HK 聲音，冇就用中文聲音）" : "呢個瀏覽器唔支援朗讀"}
          ・語音輸入：{recognitionCtor() ? "支援（要授權用咪）" : "唔支援（iPhone Safari 多數唔支援，請改用打字）"}。真機效果以你部裝置為準。
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={btnGhost} aria-label="測試朗讀" onClick={() => speakNow("耶和華是我的牧者，我必不至缺乏。詩篇二十三篇第一節。")}>
            <Volume2 size={16} className="mr-1 inline" />{speaking ? "停止朗讀" : "測試朗讀（廣東話）"}
          </button>
          <button type="button" className={btnGhost} aria-label="測試語音輸入" onClick={() => startVoice((text) => setVoiceTestText(text))}>
            <Mic size={16} className="mr-1 inline" />{listening ? "聆聽中…撳停" : "測試語音輸入"}
          </button>
          {voiceTestText && <span className="self-center font-bold">聽到：「{voiceTestText}」</span>}
        </div>
      </div>
      <div>
        <p className="mb-2 font-black">私隱與安息</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(settings.privacy)} aria-pressed={settings.privacy} aria-label={t("privacyMode")}
            onClick={() => updateSettings({ privacy: !settings.privacy })}>{t("privacyMode")}</button>
          <button type="button" className={chip(settings.sabbath)} aria-pressed={settings.sabbath} aria-label={t("sabbath")}
            onClick={() => updateSettings({ sabbath: !settings.sabbath })}>{t("sabbath")}</button>
          <button type="button" className={chip(settings.autoBlurOnLeave)} aria-pressed={settings.autoBlurOnLeave} aria-label="離開App自動遮住札記"
            onClick={() => updateSettings({ autoBlurOnLeave: !settings.autoBlurOnLeave })}>離開 App 自動遮住札記</button>
          <button type="button" className={chip(settings.autoLockOnLeave)} aria-pressed={settings.autoLockOnLeave} aria-label="離開App自動上鎖"
            onClick={() => {
              if (!settings.autoLockOnLeave && !hasPin) { toast("先設定 PIN，先用到自動上鎖"); return; }
              updateSettings({ autoLockOnLeave: !settings.autoLockOnLeave });
            }}>離開 App 自動上鎖（要 PIN）</button>
          <label className="flex items-center gap-1 font-bold">閒置自動上鎖
            <select aria-label="閒置自動上鎖分鐘" className={inputCls + " w-auto"} value={settings.idleLockMins}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v > 0 && !hasPin) { toast("先設定 PIN，先用到自動上鎖"); return; }
                updateSettings({ idleLockMins: v });
              }}>
              <option value={0}>關閉</option><option value={1}>1 分鐘</option><option value={5}>5 分鐘</option><option value={15}>15 分鐘</option>
            </select>
          </label>
          <label className="flex items-center gap-1 font-bold">365 讀經開始日
            <input type="date" aria-label="365讀經開始日" className={inputCls + " w-auto"} value={settings.planStart || ML_365_START}
              onChange={(e) => updateSettings({ planStart: e.target.value })} />
          </label>
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">私密模式一撳遮晒札記、禱告筆記同感恩內容；頁首眼睛掣隨時開關。群組成員只會睇到你標記「可分享」嘅感恩／代禱刪減版，訪客乜都睇唔到。</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input aria-label="本機 PIN" className={inputCls + " w-36"} placeholder="設定 PIN（4-8 位）" inputMode="numeric" maxLength={8}
            value={pinForm} onChange={(e) => setPinForm(e.target.value.replace(/\D/g, ""))} />
          <button type="button" className={btnGhost} aria-label="設定 PIN 鎖"
            onClick={async () => {
              if (pinForm.length < 4) { toast("PIN 最少 4 位"); return; }
              await storePin(pinForm);
              setHasPin(true); setPinForm(""); toast("PIN 鎖已設定（雜湊儲存，只存呢部裝置）");
            }}>設定 PIN 鎖</button>
          <button type="button" className={btnGhost} aria-label="移除 PIN 鎖"
            onClick={() => { localStorage.removeItem("devotion-pin"); setHasPin(false); toast("PIN 鎖已移除"); }}>移除 PIN</button>
          {hasPin && <span className="text-sm font-bold text-[var(--accent)]">PIN 鎖已啟用</span>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} aria-label="管理自訂任務" onClick={() => setPanel("custom")}>{t("customTasks")}</button>
        <button type="button" className={btnGhost} aria-label={t("export")} onClick={() => setPanel("export")}>{t("export")}／匯入</button>
        <button type="button" className={btnGhost} aria-label={t("roadmap")} onClick={() => setPanel("roadmap")}>{t("roadmap")}</button>
      </div>
      <p className="rounded-xl bg-[var(--surface2)] p-3 text-sm leading-relaxed">{t("privacyNote")}冇廣告、唔追蹤、唔賣資料。忘記 PIN 會入唔到呢部裝置嘅 App（記錄喺伺服器，換裝置或清除瀏覽器資料後重新設定）。</p>
    </div>
  );

  const panelTitles: Record<string, string> = {
    notifs: t("notifications"), export: t("export"), memorize: t("memorize"), templates: t("templates"),
    copybook: t("copywriting"), biblemap: t("bibleMap"), challenges: t("challenges"), grace: t("graceReview"),
    notes: t("worshipNotes"), sharepack: t("sharePack"), badges: t("badges"), links: t("customLinks"),
    roadmap: t("roadmap"), custom: t("customTasks"), settings: t("settings"),
  };
  const unread = notifs.filter((n) => !n.read).length;
  const tabs = [
    { id: "status" as const, label: t("status"), icon: <User size={22} /> },
    { id: "today" as const, label: t("today"), icon: <ListChecks size={22} /> },
    { id: "tree" as const, label: t("tree"), icon: <TreeDeciduous size={22} /> },
    { id: "footprint" as const, label: t("footprint"), icon: <Footprints size={22} /> },
    { id: "records" as const, label: t("records"), icon: <NotebookPen size={22} /> },
  ];

  const tryUnlock = async () => {
    if (Date.now() < pinCooldownUntil) { toast("試錯太多次，請等一陣再試"); return; }
    if (await verifyPin(pinInput)) {
      setLocked(false); setPinInput(""); setPinFails(0); lastActivity.current = Date.now();
    } else {
      const fails = pinFails + 1;
      setPinFails(fails);
      if (fails >= 5) { setPinCooldownUntil(Date.now() + 30000); setPinFails(0); toast("試錯 5 次，30 秒後再試"); }
      else toast("PIN 唔啱，再試");
    }
  };
  if (locked) {
    return (
      <div className="app-root flex min-h-screen items-center justify-center p-6" data-theme={settings.theme}>
        <div className={card + " w-full max-w-sm text-center"}>
          <Lock size={40} className="mx-auto text-[var(--accent)]" />
          <h2 className="mt-2 text-2xl font-black">個人靈修已鎖定</h2>
          <p className="text-[var(--dim)]">🌅 晨光傳播附屬產品・輸入本機 PIN 解鎖（PIN 只存呢部裝置）</p>
          <input aria-label="輸入 PIN" type="password" inputMode="numeric" className={inputCls + " mt-4 text-center text-2xl tracking-[0.5em]"}
            value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => { if (e.key === "Enter") void tryUnlock(); }} />
          <button type="button" className={btnGold + " mt-3 w-full py-3"} aria-label="解鎖"
            onClick={() => void tryUnlock()}>解鎖</button>
          {toasts.map((x) => <p key={x.id} role="status" className="mt-2 font-bold text-[var(--accent)]">{x.text}</p>)}
        </div>
      </div>
    );
  }

  return (
    <div className="app-root min-h-screen" data-theme={settings.theme}
      data-motion={settings.motion ? "reduced" : "full"} data-contrast={settings.contrast ? "high" : "normal"}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="no-print sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
          <img src={lambUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black leading-tight">{today.slice(5).replace("-", "月")}日・{["日","一","二","三","四","五","六"][parseDate(today).getDay()]}</p>
            <p className="truncate text-xs text-[var(--dim)]">晨光附屬・Lv.{lvl.level} {STAGES[stageIdx]?.name}{online ? "" : "・離線中"}</p>
          </div>
          <button type="button" className="rounded-full bg-[var(--surface2)] p-2.5" aria-label={effectivePrivacy ? "顯示札記內容" : "私密模式遮住札記"}
            aria-pressed={effectivePrivacy}
            onClick={() => { if (effectivePrivacy) { setSessionPrivacy(false); updateSettings({ privacy: false }); } else updateSettings({ privacy: true }); }}>
            {effectivePrivacy ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
          {hasPin && (
            <button type="button" className="rounded-full bg-[var(--surface2)] p-2.5" aria-label="即刻上鎖" onClick={() => setLocked(true)}>
              <Lock size={20} />
            </button>
          )}
          <button type="button" className="relative rounded-full bg-[var(--surface2)] p-2.5" aria-label={`${t("notifications")}，${unread} 未讀`}
            onClick={() => setPanel("notifs")}>
            <Bell size={20} />
            {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-xs font-black text-[var(--on-accent)]">{unread}</span>}
          </button>
          <button type="button" className="rounded-full bg-[var(--surface2)] p-2.5" aria-label={t("settings")} onClick={() => setPanel("settings")}>
            <SettingsIcon size={20} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-40 pt-4">
        {stateQ.isPending && <p className="py-16 text-center text-[var(--dim)]">{t("loading")}</p>}
        {stateQ.isError && (
          <div className={card + " text-center"}>
            <p className="font-bold">載入失敗，請檢查網絡再試。</p>
            <button type="button" className={btnGold + " mt-3"} aria-label="重新載入" onClick={() => stateQ.refetch()}>重新載入</button>
          </div>
        )}
        {data && (
          <div key={tab} className="rise-in">
            {tab === "status" && renderStatus()}
            {tab === "today" && renderToday()}
            {tab === "tree" && renderTree()}
            {tab === "footprint" && renderFootprint()}
            {tab === "records" && renderRecords()}
          </div>
        )}
        <p className="mt-6 text-center text-xs text-[var(--dim)]">🌅 晨光傳播附屬產品・經文：和合本 1919（公有領域），每日一節出處跟晨光網站・點數只累積唔扣分</p>
      </main>

      {popup && (
        <div className="no-print fixed inset-x-0 bottom-24 z-40 px-4" role="dialog" aria-label={popup.title}>
          <div className="toast-in mx-auto max-w-xl rounded-3xl border border-[var(--accent)] bg-[var(--surface)] p-4 shadow-2xl">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-black">{popup.title}</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-[var(--dim)]">{popup.body}</p>
              </div>
              <button type="button" className="rounded-full bg-[var(--surface2)] p-2" aria-label={t("close")} onClick={() => setPopup(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {popup.actions.map((a, i) => (
                <button key={a.label} type="button" className={i === 0 ? btnGold : btnGhost} aria-label={a.label} onClick={a.run}>{a.label}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((x) => (
          <p key={x.id} role="status" className="toast-in rounded-full bg-[var(--accent)] px-4 py-2 font-bold text-[var(--on-accent)] shadow-lg">{x.text}</p>
        ))}
      </div>

      {panel && (
        <div className="no-print fixed inset-0 z-40 bg-black/60" role="dialog" aria-modal="true" aria-label={panelTitles[panel] ?? panel}
          onClick={() => setPanel(null)}>
          <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-3xl bg-[var(--bg)] p-4 pb-safe sm:inset-x-auto sm:left-1/2 sm:w-full sm:max-w-2xl sm:-translate-x-1/2"
            onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center gap-2">
              <h2 className="flex-1 text-xl font-black">{panelTitles[panel] ?? panel}</h2>
              <button type="button" className="rounded-full bg-[var(--surface2)] p-2.5" aria-label={t("close")} onClick={() => setPanel(null)}>
                <X size={20} />
              </button>
            </div>
            {renderPanelContent()}
          </div>
        </div>
      )}

      {printView !== null && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white p-6 text-black" role="dialog" aria-label="列印版面">
          <div className="no-print mx-auto mb-4 flex max-w-2xl flex-wrap gap-2">
            <button type="button" className={btnGold} aria-label="下載文字檔"
              onClick={() => download(`靈修列印版-${today}.md`, printView, "text/markdown;charset=utf-8")}>
              <Download size={16} className="mr-1 inline" />下載文字檔
            </button>
            <button type="button" className={btnGhost} aria-label={t("close")} onClick={() => setPrintView(null)}>{t("close")}</button>
            <span className="self-center text-sm text-gray-600">列印／另存 PDF：用瀏覽器或裝置嘅列印功能。</span>
          </div>
          <pre className="print-sheet mx-auto max-w-2xl whitespace-pre-wrap font-sans leading-relaxed">{printView}</pre>
        </div>
      )}

      {sharePreview && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={sharePreview.title}>
          <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl bg-[var(--surface)] p-5">
            <h2 className="flex items-center gap-2 text-lg font-black"><ShieldCheck size={20} className="text-[var(--accent)]" />{sharePreview.title}</h2>
            {sharePreview.warning && <p className="mt-1 text-sm text-[var(--dim)]">{sharePreview.warning}</p>}
            {sharePreview.text && <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-[var(--surface2)] p-4 font-sans leading-relaxed">{sharePreview.text}</pre>}
            {sharePreview.imageUrl && <img src={sharePreview.imageUrl} alt="分享卡預覽" className="mt-3 w-full rounded-2xl" />}
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" className={btnGold + " py-2.5"} aria-label={sharePreview.confirmLabel}
                onClick={() => { sharePreview.onConfirm(); setSharePreview(null); }}>{sharePreview.confirmLabel}</button>
              <button type="button" className={btnGhost} aria-label={t("cancel")} onClick={() => setSharePreview(null)}>{t("cancel")}</button>
            </div>
          </div>
        </div>
      )}

      {confirm && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="alertdialog" aria-modal="true" aria-label={confirm.title}>
          <div className="w-full max-w-sm rounded-3xl bg-[var(--surface)] p-5">
            <h2 className="text-lg font-black">{confirm.title}</h2>
            <p className="mt-1 text-[var(--dim)]">{confirm.body}</p>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" className="rounded-full bg-red-700 px-4 py-2.5 font-bold text-white" aria-label={confirm.confirmLabel}
                onClick={() => { confirm.onConfirm(); setConfirm(null); }}>{confirm.confirmLabel}</button>
              {confirm.extraLabel && confirm.onExtra && (
                <button type="button" className={btnGhost} aria-label={confirm.extraLabel}
                  onClick={() => { confirm.onExtra?.(); setConfirm(null); }}>{confirm.extraLabel}</button>
              )}
              <button type="button" className={btnGhost} aria-label={t("cancel")} onClick={() => setConfirm(null)}>{t("cancel")}</button>
            </div>
          </div>
        </div>
      )}

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--bg)]/97 pb-safe backdrop-blur" aria-label="主要分頁">
        <div className="mx-auto grid max-w-3xl grid-cols-5">
          {tabs.map((item) => (
            <button key={item.id} type="button" aria-label={item.label} aria-current={tab === item.id ? "page" : undefined}
              onClick={() => { flushDraft(); setTab(item.id); if (item.id === "today") setSelectedDate(today); }}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${tab === item.id ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
              {item.icon}
              {item.label}
              <span className={`h-0.5 w-8 rounded-full ${tab === item.id ? "bg-[var(--accent)]" : "bg-transparent"}`} />
            </button>
          ))}
        </div>
      </nav>
      <span className="hidden"><CalendarDays size={1} /><Music size={1} /><Sunset size={1} /></span>
    </div>
  );
}
