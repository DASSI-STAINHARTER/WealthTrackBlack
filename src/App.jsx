import { useState, useEffect, useMemo } from "react";
// eslint-disable-next-line no-unused-vars -- motion is used as <motion.div>
import { motion, AnimatePresence } from "framer-motion";
import { Line, Pie, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  ArcElement, Tooltip, Legend, Filler
);

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const pct = (n) => `${Math.round(n)}%`;
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = (n) => String(n).padStart(2, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const monthKey = (d) => d.slice(0, 7);
// "YYYY-MM" for the month that is `back` months before the current one
const monthsAgo = (back) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const monthLabel = (key, opts = { month: "short" }) => new Date(`${key}-01T00:00`).toLocaleDateString("en-US", opts);
const sum = (list) => list.reduce((s, x) => s + x.amount, 0);
const inMonth = (list, key) => list.filter((x) => monthKey(x.date) === key);
// Change vs. last month in percent, or undefined when there is nothing to compare to
const change = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : undefined);
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

const CATEGORIES = ["Housing", "Food", "Transport", "Entertainment", "Health", "Shopping", "Savings", "Other"];
const CAT_COLORS = ["#10b981","#34d399","#6ee7b7","#a7f3d0","#059669","#047857","#065f46","#064e3b"];

// Demo data for the last six months, so the dashboard is never empty
const createSampleData = () => {
  const income = [], expenses = [];
  const freelance = [1200, 340, 900, 0, 650, 400];
  const groceries = [480, 410, 520, 450, 390, 500];
  const shopping = [160, 350, 220, 600, 180, 420];
  for (let back = 0; back < 6; back++) {
    const key = monthsAgo(back);
    income.push({ id: uid(), desc: "Salary", amount: 7500, date: `${key}-01` });
    if (freelance[back]) income.push({ id: uid(), desc: "Freelance", amount: freelance[back], date: `${key}-01` });
    expenses.push(
      { id: uid(), desc: "Rent", amount: 2200, category: "Housing", date: `${key}-01` },
      { id: uid(), desc: "Groceries", amount: groceries[back], category: "Food", date: `${key}-01` },
      { id: uid(), desc: "Public transport", amount: 120, category: "Transport", date: `${key}-01` },
      { id: uid(), desc: "Clothing", amount: shopping[back], category: "Shopping", date: `${key}-01` },
    );
  }
  return {
    income, expenses,
    goals: [
      { id: uid(), name: "Emergency Fund", target: 15000, saved: 9200 },
      { id: uid(), name: "New Laptop", target: 3500, saved: 3500 },
      { id: uid(), name: "Family Trip", target: 5000, saved: 1800 },
    ],
  };
};

// ─── Browser storage ─────────────────────────────────────────────────────────
const USER_KEY = "wealthtrack:user";
const dataKey = (user) => `wealthtrack:data:${user.email}`;
const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is blocked or full */ } };

// ─── Wealth Score Algorithm ──────────────────────────────────────────────────
function calcWealthScore(income, expenses, goals) {
  if (!income.length) return 0;
  const totalInc = income.reduce((s, i) => s + i.amount, 0);
  const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
  const savings = totalInc - totalExp;
  const savingsRate = totalInc > 0 ? (savings / totalInc) * 100 : 0;
  const expenseRatio = totalInc > 0 ? (totalExp / totalInc) * 100 : 100;
  const goalsCompleted = goals.filter((g) => g.saved >= g.target).length;
  const goalScore = goals.length > 0 ? (goalsCompleted / goals.length) * 100 : 50;

  let score = 0;
  score += Math.min(savingsRate * 1.5, 40);
  score += Math.max(40 - expenseRatio * 0.4, 0);
  score += goalScore * 0.2;
  return Math.min(Math.round(score), 100);
}

// ─── Styles (injected via style tag) ────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#0a0a0a;--bg2:#111111;--bg3:#161616;--bg4:#1c1c1c;
  --em:#10b981;--em2:#059669;--em3:#34d399;
  --text:#f1f5f4;--muted:#6b7280;--border:rgba(16,185,129,.15);
  --glass:rgba(255,255,255,.03);--glass2:rgba(16,185,129,.06);
}
body{background:var(--bg);color:var(--text);font-family:'DM Sans',sans-serif;min-height:100vh;overflow-x:hidden}
h1,h2,h3,h4,h5{font-family:'Syne',sans-serif}
::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:var(--bg)}::-webkit-scrollbar-thumb{background:var(--em2);border-radius:2px}
.noise::before{content:'';position:fixed;inset:0;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");pointer-events:none;z-index:0;opacity:.4}
.glass{background:var(--glass);backdrop-filter:blur(20px);border:1px solid var(--border);border-radius:16px}
.glass-em{background:var(--glass2);backdrop-filter:blur(20px);border:1px solid rgba(16,185,129,.25);border-radius:16px}
.btn-em{background:linear-gradient(135deg,var(--em),var(--em2));color:#000;font-family:'Syne',sans-serif;font-weight:700;border:none;border-radius:10px;cursor:pointer;transition:all .2s;letter-spacing:.03em}
.btn-em:hover{transform:translateY(-1px);box-shadow:0 8px 25px rgba(16,185,129,.3)}
.btn-ghost{background:transparent;border:1px solid var(--border);color:var(--text);font-family:'DM Sans',sans-serif;border-radius:10px;cursor:pointer;transition:all .2s}
.btn-ghost:hover{border-color:var(--em);color:var(--em)}
input,select{background:var(--bg3);border:1px solid var(--border);color:var(--text);border-radius:8px;font-family:'DM Sans',sans-serif;transition:border .2s;outline:none}
input:focus,select:focus{border-color:var(--em)}
input::placeholder{color:var(--muted)}
select option{background:var(--bg3)}
.tag{background:rgba(16,185,129,.1);color:var(--em3);border:1px solid rgba(16,185,129,.2);border-radius:6px;font-size:.75rem;padding:2px 8px;font-weight:500}
.score-ring{transform:rotate(-90deg)}
@keyframes pulse-em{0%,100%{box-shadow:0 0 0 0 rgba(16,185,129,.3)}50%{box-shadow:0 0 0 8px rgba(16,185,129,0)}}
.pulse{animation:pulse-em 2.5s infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes drift{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-12px) scale(1.01)}}
.drift{animation:drift 8s ease-in-out infinite}
`;

// ─── Components ──────────────────────────────────────────────────────────────

function GlowOrb({ x, y, size = 400, color = "#10b981", opacity = 0.06 }) {
  return (
    <div style={{
      position: "fixed", left: x, top: y, width: size, height: size,
      borderRadius: "50%", background: color, opacity,
      filter: `blur(${size * 0.4}px)`, pointerEvents: "none", zIndex: 0
    }} />
  );
}

function StatCard({ label, value, sub, trend, lowerIsBetter = false, delay = 0 }) {
  return (
    <motion.div className="glass" initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.5 }}
      style={{ padding: "24px", position: "relative", overflow: "hidden" }}>
      <div style={{ fontSize: ".75rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: "1.9rem", fontFamily: "'Syne',sans-serif", fontWeight: 700, color: "var(--text)" }}>{value}</div>
      {sub && <div style={{ fontSize: ".8rem", color: "var(--muted)", marginTop: 4 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ marginTop: 8, fontSize: ".8rem", color: (lowerIsBetter ? trend <= 0 : trend >= 0) ? "var(--em)" : "#f87171", fontWeight: 600 }}>
          {trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}% vs last month
        </div>
      )}
      <div style={{
        position: "absolute", bottom: -20, right: -20, width: 80, height: 80,
        borderRadius: "50%", background: "var(--em)", opacity: .04
      }} />
    </motion.div>
  );
}

function WealthScoreRing({ score }) {
  const r = 52, c = 2 * Math.PI * r;
  const dash = (score / 100) * c;
  const color = score >= 70 ? "#10b981" : score >= 40 ? "#f59e0b" : "#ef4444";
  const label = score >= 80 ? "Excellent" : score >= 60 ? "Strong" : score >= 40 ? "Building" : "Needs Work";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width="130" height="130" className="score-ring">
        <circle cx="65" cy="65" r={r} fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="8" />
        <motion.circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c}
          animate={{ strokeDashoffset: c - dash }}
          transition={{ duration: 1.5, ease: "easeOut", delay: .3 }} />
      </svg>
      <div style={{ marginTop: -96, height: 92, textAlign: "center", position: "relative", zIndex: 1 }}>
        <motion.div style={{ fontSize: "2rem", fontFamily: "'Syne',sans-serif", fontWeight: 800, color }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .8 }}>{score}</motion.div>
        <div style={{ fontSize: ".7rem", color: "var(--muted)", marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

function AlertBanner({ alerts }) {
  if (!alerts.length) return null;
  const icons = { warning: "⚠", success: "✦", info: "◈" };
  const colors = { warning: "#f59e0b", success: "#10b981", info: "#60a5fa" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {alerts.map((a, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * .1 }}
          style={{
            display: "flex", alignItems: "center", gap: 10, padding: "12px 16px",
            background: `rgba(${a.type === "warning" ? "245,158,11" : a.type === "success" ? "16,185,129" : "96,165,250"},.08)`,
            border: `1px solid rgba(${a.type === "warning" ? "245,158,11" : a.type === "success" ? "16,185,129" : "96,165,250"},.2)`,
            borderRadius: 10, fontSize: ".85rem"
          }}>
          <span style={{ color: colors[a.type], fontSize: "1rem" }}>{icons[a.type]}</span>
          <span style={{ color: "var(--text)" }}>{a.msg}</span>
        </motion.div>
      ))}
    </div>
  );
}

function GoalCard({ goal, onUpdate, onDelete }) {
  const pctDone = Math.min((goal.saved / goal.target) * 100, 100);
  const done = goal.saved >= goal.target;
  return (
    <motion.div className={done ? "glass-em" : "glass"} layout
      style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: "1rem" }}>{goal.name}</div>
          <div style={{ fontSize: ".8rem", color: "var(--muted)", marginTop: 2 }}>
            {fmt(goal.saved)} <span style={{ color: "var(--muted)" }}>/ {fmt(goal.target)}</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {done && <span className="tag">✓ Achieved</span>}
          <button className="btn-ghost" onClick={() => onDelete(goal.id)}
            style={{ padding: "4px 10px", fontSize: ".75rem" }}>✕</button>
        </div>
      </div>
      <div style={{ background: "rgba(255,255,255,.05)", borderRadius: 6, height: 6, overflow: "hidden" }}>
        <motion.div initial={{ width: 0 }} animate={{ width: `${pctDone}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ height: "100%", background: done ? "var(--em)" : "linear-gradient(90deg,var(--em2),var(--em3))", borderRadius: 6 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: ".8rem", color: done ? "var(--em)" : "var(--muted)", fontWeight: 600 }}>{pct(pctDone)} complete</span>
        <input type="number" placeholder="Add savings" min="0"
          style={{ width: 120, padding: "6px 10px", fontSize: ".8rem" }}
          onKeyDown={(e) => { if (e.key === "Enter") { onUpdate(goal.id, +e.target.value); e.target.value = ""; } }} />
      </div>
    </motion.div>
  );
}

// ─── Landing Page ─────────────────────────────────────────────────────────────
function LandingPage({ onEnter }) {
  const features = [
    { icon: "◎", title: "Wealth Score™", desc: "Proprietary algorithm that distills your entire financial health into one powerful metric." },
    { icon: "⬡", title: "Smart Alerts", desc: "Real-time intelligence flags overspending, celebrates wins, and surfaces actionable insights." },
    { icon: "◈", title: "Wealth Projection", desc: "See exactly where you'll be in 5 years based on your current savings trajectory." },
    { icon: "⬢", title: "Goal Engine", desc: "Set financial targets with visual progress tracking and auto-calculated timelines." },
  ];

  const plans = [
    { name: "Free", price: "$0", features: ["3 Goals", "Basic analytics", "Monthly overview", "Standard alerts"] },
    { name: "Black", price: "$19", features: ["Unlimited goals", "AI-powered insights", "Wealth Score™", "Priority support", "Export reports", "Advanced projections"], highlight: true },
  ];

  return (
    <div className="noise" style={{ minHeight: "100vh", position: "relative" }}>
      <GlowOrb x="-10%" y="-5%" size={600} />
      <GlowOrb x="70%" y="40%" size={500} opacity={0.04} />

      {/* Nav */}
      <nav style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "20px 40px", position: "relative", zIndex: 10,
        borderBottom: "1px solid var(--border)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, background: "linear-gradient(135deg,var(--em),var(--em2))",
            borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: ".9rem", color: "#000", fontFamily: "'Syne',sans-serif"
          }}>W</div>
          <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, letterSpacing: ".02em" }}>
            WealthTrack <span style={{ color: "var(--em)" }}>Black</span>
          </span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button className="btn-ghost" style={{ padding: "10px 20px", fontSize: ".85rem" }} onClick={onEnter}>Sign In</button>
          <button className="btn-em" style={{ padding: "10px 24px", fontSize: ".85rem" }} onClick={onEnter}>Get Started</button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign: "center", padding: "100px 40px 80px", position: "relative", zIndex: 1 }}>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8 }}>
          <div className="tag" style={{ fontSize: ".75rem", padding: "6px 14px", marginBottom: 24, display: "inline-block" }}>
            ✦ Now in Open Beta
          </div>
          <h1 style={{
            fontSize: "clamp(3rem,8vw,6.5rem)", fontWeight: 800, lineHeight: 1.05,
            background: "linear-gradient(135deg, #f1f5f4 30%, #10b981)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            marginBottom: 24
          }}>
            Financial Control.<br />Elevated.
          </h1>
          <p style={{ fontSize: "1.2rem", color: "var(--muted)", maxWidth: 480, margin: "0 auto 40px", lineHeight: 1.7 }}>
            The financial intelligence platform built for ambitious professionals who refuse to leave money on the table.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn-em pulse" style={{ padding: "16px 40px", fontSize: "1rem" }} onClick={onEnter}>
              Launch Dashboard →
            </button>
            <button className="btn-ghost" style={{ padding: "16px 32px", fontSize: "1rem" }}>
              Watch Demo
            </button>
          </div>
        </motion.div>

        {/* Dashboard preview mockup */}
        <motion.div initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 20 }}
          transition={{ delay: .4, duration: 1 }} className="drift"
          style={{ marginTop: 80, position: "relative", display: "inline-block" }}>
          <div style={{
            width: "min(900px, 90vw)", margin: "0 auto", padding: "24px",
            background: "rgba(255,255,255,.02)", borderRadius: 20,
            border: "1px solid var(--border)", backdropFilter: "blur(10px)",
            boxShadow: "0 40px 100px rgba(0,0,0,.5), 0 0 0 1px rgba(16,185,129,.05)"
          }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 12 }}>
              {["Net Worth", "Monthly Savings", "Wealth Score™"].map((t, i) => (
                <div key={t} style={{
                  background: "var(--bg3)", borderRadius: 12, padding: "16px",
                  border: "1px solid var(--border)"
                }}>
                  <div style={{ fontSize: ".7rem", color: "var(--muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>{t}</div>
                  <div style={{ fontSize: "1.4rem", fontFamily: "'Syne',sans-serif", fontWeight: 700, color: i === 2 ? "var(--em)" : "var(--text)" }}>
                    {["$142,800", "+$3,240", "84"][i]}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ height: 120, background: "var(--bg3)", borderRadius: 12, border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: "90%", height: "60%", background: "linear-gradient(180deg,rgba(16,185,129,.15),transparent)", borderRadius: 4, position: "relative" }}>
                <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} viewBox="0 0 400 80" preserveAspectRatio="none">
                  <polyline points="0,70 50,60 100,55 150,40 200,35 250,20 300,15 350,8 400,5" fill="none" stroke="var(--em)" strokeWidth="2" />
                </svg>
              </div>
            </div>
          </div>
          <div style={{
            position: "absolute", inset: -1, borderRadius: 21,
            background: "linear-gradient(135deg,rgba(16,185,129,.1),transparent,rgba(16,185,129,.05))",
            pointerEvents: "none"
          }} />
        </motion.div>
      </section>

      {/* Features */}
      <section style={{ padding: "80px 40px", position: "relative", zIndex: 1, maxWidth: 1100, margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ textAlign: "center", marginBottom: 60 }}>
          <h2 style={{ fontSize: "clamp(1.8rem,4vw,3rem)", fontWeight: 800, marginBottom: 16 }}>
            Built for the <span style={{ color: "var(--em)" }}>top 1%</span>
          </h2>
          <p style={{ color: "var(--muted)", fontSize: "1rem" }}>Every feature engineered for elite financial performance.</p>
        </motion.div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 20 }}>
          {features.map((f, i) => (
            <motion.div key={f.title} className="glass" initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .1 }}
              whileHover={{ borderColor: "rgba(16,185,129,.4)", y: -4 }}
              style={{ padding: "28px 24px", cursor: "default" }}>
              <div style={{ fontSize: "1.8rem", marginBottom: 12, color: "var(--em)" }}>{f.icon}</div>
              <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 8, fontSize: "1rem" }}>{f.title}</h3>
              <p style={{ color: "var(--muted)", fontSize: ".875rem", lineHeight: 1.6 }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section style={{ padding: "80px 40px", position: "relative", zIndex: 1, maxWidth: 800, margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ textAlign: "center", marginBottom: 60 }}>
          <h2 style={{ fontSize: "clamp(1.8rem,4vw,3rem)", fontWeight: 800, marginBottom: 16 }}>Simple, elite pricing</h2>
          <p style={{ color: "var(--muted)" }}>Invest in your financial future for less than a daily coffee.</p>
        </motion.div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {plans.map((p, i) => (
            <motion.div key={p.name} className={p.highlight ? "glass-em" : "glass"}
              initial={{ opacity: 0, scale: .95 }} whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }} transition={{ delay: i * .15 }}
              style={{ padding: "32px", position: "relative", overflow: "hidden" }}>
              {p.highlight && (
                <div style={{
                  position: "absolute", top: 16, right: 16,
                  background: "var(--em)", color: "#000", fontSize: ".7rem",
                  fontWeight: 700, padding: "4px 10px", borderRadius: 20,
                  fontFamily: "'Syne',sans-serif", letterSpacing: ".05em"
                }}>POPULAR</div>
              )}
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.1rem", marginBottom: 8 }}>{p.name}</div>
              <div style={{ fontSize: "2.5rem", fontFamily: "'Syne',sans-serif", fontWeight: 800, color: p.highlight ? "var(--em)" : "var(--text)", marginBottom: 4 }}>
                {p.price}<span style={{ fontSize: "1rem", color: "var(--muted)", fontWeight: 400 }}>/mo</span>
              </div>
              <div style={{ margin: "20px 0", borderTop: "1px solid var(--border)" }} />
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 28 }}>
                {p.features.map((f) => (
                  <div key={f} style={{ display: "flex", gap: 10, fontSize: ".875rem", color: "var(--muted)" }}>
                    <span style={{ color: "var(--em)" }}>✓</span> {f}
                  </div>
                ))}
              </div>
              <button className={p.highlight ? "btn-em" : "btn-ghost"}
                style={{ width: "100%", padding: "12px", fontSize: ".9rem" }} onClick={onEnter}>
                {p.highlight ? "Get Black →" : "Start Free"}
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        borderTop: "1px solid var(--border)", padding: "32px 40px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        color: "var(--muted)", fontSize: ".8rem", position: "relative", zIndex: 1, flexWrap: "wrap", gap: 12
      }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>
          WealthTrack <span style={{ color: "var(--em)" }}>Black</span>
          <span style={{ fontWeight: 400, marginLeft: 8, color: "var(--muted)", fontFamily: "'DM Sans',sans-serif" }}>© 2026</span>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          {["Privacy", "Terms", "Security", "Contact"].map(l => (
            <a key={l} href="#" style={{ color: "var(--muted)", textDecoration: "none" }}
              onMouseEnter={e => e.target.style.color = "var(--em)"}
              onMouseLeave={e => e.target.style.color = "var(--muted)"}>{l}</a>
          ))}
        </div>
      </footer>
    </div>
  );
}

// ─── Auth Page ────────────────────────────────────────────────────────────────
function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email || !pass) return setErr("Please fill in all fields.");
    if (mode === "signup" && !name) return setErr("Please enter your name.");
    setLoading(true); setErr("");
    await new Promise(r => setTimeout(r, 900));
    setLoading(false);
    onAuth({ email, name: name || email.split("@")[0] });
  };

  return (
    <div className="noise" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <GlowOrb x="20%" y="20%" size={400} />
      <GlowOrb x="60%" y="60%" size={350} opacity={0.05} />
      <motion.div initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .5 }}
        className="glass" style={{ width: "100%", maxWidth: 420, padding: "40px 36px", position: "relative", zIndex: 1 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{
            width: 48, height: 48, background: "linear-gradient(135deg,var(--em),var(--em2))",
            borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px", fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.2rem", color: "#000"
          }}>W</div>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.5rem", marginBottom: 6 }}>
            {mode === "signin" ? "Welcome back" : "Create account"}
          </h2>
          <p style={{ color: "var(--muted)", fontSize: ".875rem" }}>
            {mode === "signin" ? "Sign in to your dashboard" : "Start your financial journey"}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {mode === "signup" && (
            <input placeholder="Full name" value={name} onChange={e => setName(e.target.value)}
              style={{ padding: "13px 16px", fontSize: ".9rem" }} />
          )}
          <input placeholder="Email address" type="email" value={email} onChange={e => setEmail(e.target.value)}
            style={{ padding: "13px 16px", fontSize: ".9rem" }} />
          <input placeholder="Password" type="password" value={pass} onChange={e => setPass(e.target.value)}
            style={{ padding: "13px 16px", fontSize: ".9rem" }}
            onKeyDown={e => e.key === "Enter" && submit()} />
          {err && <div style={{ fontSize: ".8rem", color: "#f87171", padding: "10px 14px", background: "rgba(248,113,113,.08)", borderRadius: 8, border: "1px solid rgba(248,113,113,.2)" }}>{err}</div>}
          <button className="btn-em" style={{ padding: "14px", fontSize: ".95rem", marginTop: 4 }} onClick={submit} disabled={loading}>
            {loading ? <span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>◌</span> : mode === "signin" ? "Sign In →" : "Create Account →"}
          </button>
          <div style={{ textAlign: "center", color: "var(--muted)", fontSize: ".85rem" }}>
            {mode === "signin" ? "Don't have an account? " : "Already have one? "}
            <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setErr(""); }}
              style={{ background: "none", border: "none", color: "var(--em)", cursor: "pointer", fontWeight: 600 }}>
              {mode === "signin" ? "Sign up" : "Sign in"}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 24, padding: "16px", background: "rgba(16,185,129,.05)", borderRadius: 10, border: "1px solid rgba(16,185,129,.15)" }}>
          <div style={{ fontSize: ".75rem", color: "var(--muted)", textAlign: "center" }}>
            Demo login: any email and password will work. Your data stays in this browser only.
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [data, setData] = useState(() => load(dataKey(user)) ?? createSampleData());
  useEffect(() => save(dataKey(user), data), [user, data]);
  const [newIncome, setNewIncome] = useState({ desc: "", amount: "", date: today() });
  const [newExpense, setNewExpense] = useState({ desc: "", amount: "", category: "Food", date: today() });
  const [newGoal, setNewGoal] = useState({ name: "", target: "" });

  // Derived stats
  const curMonth = useMemo(() => monthKey(today()), []);
  const curIncome = useMemo(() => data.income.filter(i => monthKey(i.date) === curMonth), [data, curMonth]);
  const curExpenses = useMemo(() => data.expenses.filter(e => monthKey(e.date) === curMonth), [data, curMonth]);
  const totalIncome = useMemo(() => curIncome.reduce((s, i) => s + i.amount, 0), [curIncome]);
  const totalExpenses = useMemo(() => curExpenses.reduce((s, e) => s + e.amount, 0), [curExpenses]);
  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
  const wealthScore = useMemo(() => calcWealthScore(curIncome, curExpenses, data.goals), [curIncome, curExpenses, data.goals]);

  const lastIncome = sum(inMonth(data.income, monthsAgo(1)));
  const lastExpenses = sum(inMonth(data.expenses, monthsAgo(1)));

  // Alerts
  const alerts = useMemo(() => {
    const a = [];
    if (savingsRate < 10 && totalIncome > 0) a.push({ type: "warning", msg: `Low savings rate (${pct(savingsRate)}). Aim for 20%+ to build lasting wealth.` });
    if (savingsRate >= 30) a.push({ type: "success", msg: `Outstanding! You're saving ${pct(savingsRate)} of income this month. 🏆` });
    const expRatio = totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 0;
    if (expRatio > 80 && totalIncome > 0) a.push({ type: "warning", msg: `High expense ratio (${pct(expRatio)}). Review discretionary spending.` });
    const achieved = data.goals.filter(g => g.saved >= g.target);
    if (achieved.length > 0) a.push({ type: "success", msg: `Goal achieved: "${achieved[achieved.length - 1].name}" 🎯` });
    if (!a.length) a.push({ type: "info", msg: "Dashboard is up to date. Keep tracking your transactions." });
    return a;
  }, [savingsRate, totalIncome, totalExpenses, data.goals]);

  // Projection
  const monthlyAvg = useMemo(() => {
    const months = [...new Set(data.income.map(i => monthKey(i.date)))];
    if (!months.length) return 0;
    const totalSaved = data.income.reduce((s, i) => s + i.amount, 0) - data.expenses.reduce((s, e) => s + e.amount, 0);
    return totalSaved / months.length;
  }, [data]);

  const projections = useMemo(() => {
    return [1, 2, 3, 5, 10].map(y => ({ years: y, value: Math.max(monthlyAvg * 12 * y, 0) }));
  }, [monthlyAvg]);

  // Chart data
  const catData = useMemo(() => {
    const cats = {};
    curExpenses.forEach(e => { cats[e.category] = (cats[e.category] || 0) + e.amount; });
    return {
      labels: Object.keys(cats),
      datasets: [{ data: Object.values(cats), backgroundColor: CAT_COLORS, borderColor: "#0a0a0a", borderWidth: 2 }]
    };
  }, [curExpenses]);

  const lineData = useMemo(() => {
    const months = [5, 4, 3, 2, 1, 0].map(monthsAgo);
    const savings = months.map(m => sum(inMonth(data.income, m)) - sum(inMonth(data.expenses, m)));
    return {
      labels: months.map(m => monthLabel(m)),
      datasets: [{
        label: "Net Savings",
        data: savings,
        fill: true,
        backgroundColor: "rgba(16,185,129,.08)",
        borderColor: "#10b981",
        borderWidth: 2,
        pointBackgroundColor: "#10b981",
        pointRadius: 4,
        tension: .4
      }]
    };
  }, [data]);

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1c1c1c", titleColor: "#f1f5f4", bodyColor: "#6b7280", borderColor: "rgba(16,185,129,.3)", borderWidth: 1 } },
    scales: { x: { grid: { color: "rgba(255,255,255,.04)" }, ticks: { color: "#6b7280" } }, y: { grid: { color: "rgba(255,255,255,.04)" }, ticks: { color: "#6b7280", callback: v => "$" + v.toLocaleString() } } }
  };

  const pieOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: "right", labels: { color: "#6b7280", font: { family: "'DM Sans'" } } }, tooltip: { backgroundColor: "#1c1c1c", titleColor: "#f1f5f4", bodyColor: "#6b7280" } }
  };

  // CRUD
  const addIncome = () => {
    if (!newIncome.desc || !newIncome.amount) return;
    setData(d => ({ ...d, income: [...d.income, { ...newIncome, id: uid(), amount: +newIncome.amount }] }));
    setNewIncome({ desc: "", amount: "", date: today() });
  };

  const addExpense = () => {
    if (!newExpense.desc || !newExpense.amount) return;
    setData(d => ({ ...d, expenses: [...d.expenses, { ...newExpense, id: uid(), amount: +newExpense.amount }] }));
    setNewExpense({ desc: "", amount: "", category: "Food", date: today() });
  };

  const addGoal = () => {
    if (!newGoal.name || !newGoal.target) return;
    setData(d => ({ ...d, goals: [...d.goals, { id: uid(), name: newGoal.name, target: +newGoal.target, saved: 0 }] }));
    setNewGoal({ name: "", target: "" });
  };

  const updateGoal = (id, addAmt) => {
    setData(d => ({ ...d, goals: d.goals.map(g => g.id === id ? { ...g, saved: Math.min(g.saved + addAmt, g.target * 1.5) } : g) }));
  };

  const deleteGoal = (id) => setData(d => ({ ...d, goals: d.goals.filter(g => g.id !== id) }));

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "income", label: "Income" },
    { id: "expenses", label: "Expenses" },
    { id: "goals", label: "Goals" },
    { id: "insights", label: "Insights" },
  ];

  return (
    <div className="noise" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <GlowOrb x="-5%" y="10%" size={400} />
      <GlowOrb x="80%" y="60%" size={350} opacity={0.04} />

      {/* Sidebar + Main */}
      <div style={{ display: "flex", flex: 1, position: "relative", zIndex: 1 }}>
        {/* Sidebar */}
        <aside style={{
          width: 220, background: "var(--bg2)", borderRight: "1px solid var(--border)",
          display: "flex", flexDirection: "column", padding: "24px 0", position: "sticky", top: 0, height: "100vh"
        }}>
          <div style={{ padding: "0 20px 24px", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 34, height: 34, background: "linear-gradient(135deg,var(--em),var(--em2))",
                borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 800, fontSize: "1rem", color: "#000", fontFamily: "'Syne',sans-serif"
              }}>W</div>
              <div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: ".85rem" }}>WealthTrack</div>
                <div style={{ fontSize: ".7rem", color: "var(--em)" }}>Black</div>
              </div>
            </div>
          </div>

          <div style={{ padding: "20px 12px", flex: 1 }}>
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                style={{
                  width: "100%", textAlign: "left", padding: "11px 12px", borderRadius: 8,
                  border: "none", cursor: "pointer", marginBottom: 4, fontSize: ".875rem",
                  background: activeTab === t.id ? "rgba(16,185,129,.1)" : "transparent",
                  color: activeTab === t.id ? "var(--em)" : "var(--muted)",
                  borderLeft: activeTab === t.id ? "2px solid var(--em)" : "2px solid transparent",
                  transition: "all .15s", fontFamily: "'DM Sans',sans-serif", fontWeight: activeTab === t.id ? 600 : 400
                }}>
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ padding: "16px 12px", borderTop: "1px solid var(--border)" }}>
            <div style={{ background: "var(--bg3)", borderRadius: 10, padding: "12px", marginBottom: 10 }}>
              <div style={{ fontSize: ".7rem", color: "var(--muted)", marginBottom: 2 }}>Signed in as</div>
              <div style={{ fontSize: ".8rem", fontWeight: 600, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user?.name || "User"}
              </div>
              <div className="tag" style={{ marginTop: 6, fontSize: ".65rem" }}>Black Tier ✦</div>
            </div>
            <button className="btn-ghost" style={{ width: "100%", padding: "9px", fontSize: ".8rem" }} onClick={onLogout}>
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: "32px", overflowY: "auto", maxHeight: "100vh" }}>
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }} transition={{ duration: .3 }}>

              {/* OVERVIEW */}
              {activeTab === "overview" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.7rem" }}>
                        {greeting()}, {user?.name?.split(" ")[0]} 👋
                      </h1>
                      <p style={{ color: "var(--muted)", fontSize: ".875rem", marginTop: 4 }}>
                        {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                      </p>
                    </div>
                    <div className="tag" style={{ fontSize: ".8rem", padding: "8px 16px" }}>{monthLabel(curMonth, { month: "short", year: "numeric" })}</div>
                  </div>

                  {/* Stats grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 16 }}>
                    <StatCard label="Monthly Income" value={fmt(totalIncome)} trend={change(totalIncome, lastIncome)} delay={0} />
                    <StatCard label="Monthly Expenses" value={fmt(totalExpenses)} trend={change(totalExpenses, lastExpenses)} lowerIsBetter delay={.05} />
                    <StatCard label="Net Savings" value={fmt(netSavings)} sub={`${pct(savingsRate)} savings rate`} trend={change(netSavings, lastIncome - lastExpenses)} delay={.1} />
                    <StatCard label="Wealth Score™" value={wealthScore} sub="Out of 100" delay={.15} />
                  </div>

                  {/* Score + Alerts */}
                  <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 16 }}>
                    <motion.div className="glass-em" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .2 }}
                      style={{ padding: "28px 32px", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, minWidth: 180 }}>
                      <div style={{ fontSize: ".75rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: ".1em" }}>Wealth Score™</div>
                      <WealthScoreRing score={wealthScore} />
                    </motion.div>
                    <motion.div className="glass" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .25 }}
                      style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 4 }}>Smart Alerts</div>
                      <AlertBanner alerts={alerts} />
                    </motion.div>
                  </div>

                  {/* Charts */}
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
                    <div className="glass" style={{ padding: "24px" }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16, fontSize: ".95rem" }}>6-Month Savings Trend</div>
                      <div style={{ height: 200 }}><Line data={lineData} options={chartOptions} /></div>
                    </div>
                    <div className="glass" style={{ padding: "24px" }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16, fontSize: ".95rem" }}>Spending by Category</div>
                      <div style={{ height: 200 }}>{catData.labels.length > 0 ? <Doughnut data={catData} options={pieOptions} /> : <div style={{ color: "var(--muted)", fontSize: ".875rem", textAlign: "center", paddingTop: 80 }}>No expenses yet</div>}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* INCOME */}
              {activeTab === "income" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.7rem" }}>Income</h1>
                  <div className="glass-em" style={{ padding: "24px" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>Add Income</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 10 }}>
                      <input placeholder="Description (e.g., Salary)" value={newIncome.desc}
                        onChange={e => setNewIncome(p => ({ ...p, desc: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem" }} />
                      <input type="number" placeholder="Amount" value={newIncome.amount}
                        onChange={e => setNewIncome(p => ({ ...p, amount: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem", width: 130 }} />
                      <input type="date" value={newIncome.date}
                        onChange={e => setNewIncome(p => ({ ...p, date: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem" }} />
                      <button className="btn-em" style={{ padding: "11px 20px", fontSize: ".875rem" }} onClick={addIncome}>+ Add</button>
                    </div>
                  </div>
                  <div className="glass" style={{ padding: "24px" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>Transactions</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {data.income.sort((a, b) => b.date.localeCompare(a.date)).map(item => (
                        <div key={item.id} style={{
                          display: "flex", justifyContent: "space-between", alignItems: "center",
                          padding: "14px 16px", background: "var(--bg3)", borderRadius: 10,
                          border: "1px solid var(--border)"
                        }}>
                          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                            <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(16,185,129,.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--em)", fontWeight: 700 }}>↑</div>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: ".9rem" }}>{item.desc}</div>
                              <div style={{ fontSize: ".75rem", color: "var(--muted)" }}>{item.date}</div>
                            </div>
                          </div>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, color: "var(--em)", fontSize: "1rem" }}>+{fmt(item.amount)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* EXPENSES */}
              {activeTab === "expenses" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.7rem" }}>Expenses</h1>
                  <div className="glass" style={{ padding: "24px", border: "1px solid rgba(248,113,113,.2)", background: "rgba(248,113,113,.03)" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>Add Expense</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto auto", gap: 10 }}>
                      <input placeholder="Description" value={newExpense.desc}
                        onChange={e => setNewExpense(p => ({ ...p, desc: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem" }} />
                      <input type="number" placeholder="Amount" value={newExpense.amount}
                        onChange={e => setNewExpense(p => ({ ...p, amount: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem", width: 120 }} />
                      <select value={newExpense.category} onChange={e => setNewExpense(p => ({ ...p, category: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem" }}>
                        {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                      </select>
                      <input type="date" value={newExpense.date}
                        onChange={e => setNewExpense(p => ({ ...p, date: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem" }} />
                      <button className="btn-em" style={{ padding: "11px 20px", fontSize: ".875rem" }} onClick={addExpense}>+ Add</button>
                    </div>
                  </div>
                  <div className="glass" style={{ padding: "24px" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>All Expenses</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {data.expenses.sort((a, b) => b.date.localeCompare(a.date)).map((item, idx) => (
                        <motion.div key={item.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * .03 }}
                          style={{
                            display: "flex", justifyContent: "space-between", alignItems: "center",
                            padding: "14px 16px", background: "var(--bg3)", borderRadius: 10, border: "1px solid var(--border)"
                          }}>
                          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                            <div style={{
                              width: 36, height: 36, borderRadius: 10,
                              background: `${CAT_COLORS[CATEGORIES.indexOf(item.category) % CAT_COLORS.length]}20`,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              color: CAT_COLORS[CATEGORIES.indexOf(item.category) % CAT_COLORS.length], fontWeight: 700, fontSize: ".75rem"
                            }}>{item.category.slice(0, 2).toUpperCase()}</div>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: ".9rem" }}>{item.desc}</div>
                              <div style={{ fontSize: ".75rem", color: "var(--muted)" }}>{item.category} · {item.date}</div>
                            </div>
                          </div>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, color: "#f87171", fontSize: "1rem" }}>-{fmt(item.amount)}</div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* GOALS */}
              {activeTab === "goals" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.7rem" }}>Savings Goals</h1>
                  <div className="glass" style={{ padding: "24px" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>Create New Goal</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 10 }}>
                      <input placeholder="Goal name (e.g., Down Payment)" value={newGoal.name}
                        onChange={e => setNewGoal(p => ({ ...p, name: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem" }} />
                      <input type="number" placeholder="Target amount" value={newGoal.target}
                        onChange={e => setNewGoal(p => ({ ...p, target: e.target.value }))}
                        style={{ padding: "11px 14px", fontSize: ".875rem", width: 160 }} />
                      <button className="btn-em" style={{ padding: "11px 20px", fontSize: ".875rem" }} onClick={addGoal}>+ Create</button>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <AnimatePresence>
                      {data.goals.map(g => (
                        <GoalCard key={g.id} goal={g} onUpdate={updateGoal} onDelete={deleteGoal} />
                      ))}
                    </AnimatePresence>
                    {!data.goals.length && (
                      <div className="glass" style={{ padding: "40px", textAlign: "center", color: "var(--muted)" }}>
                        No goals yet. Create your first savings goal above.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* INSIGHTS */}
              {activeTab === "insights" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.7rem" }}>Wealth Insights</h1>

                  {/* Projection */}
                  <div className="glass-em" style={{ padding: "28px" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: "1.1rem", marginBottom: 8 }}>
                      Wealth Projection™
                    </div>
                    <p style={{ color: "var(--muted)", fontSize: ".875rem", marginBottom: 24, lineHeight: 1.6 }}>
                      Based on your average monthly savings of <strong style={{ color: "var(--em)" }}>{fmt(monthlyAvg)}</strong>, here's where you'll be:
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
                      {projections.map((p, i) => (
                        <motion.div key={p.years} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * .1 }}
                          style={{
                            textAlign: "center", padding: "20px 12px",
                            background: i === 4 ? "rgba(16,185,129,.1)" : "var(--bg3)",
                            borderRadius: 12, border: `1px solid ${i === 4 ? "rgba(16,185,129,.3)" : "var(--border)"}`,
                          }}>
                          <div style={{ fontSize: ".75rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>
                            {p.years} yr{p.years > 1 ? "s" : ""}
                          </div>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: "1.1rem", color: i === 4 ? "var(--em)" : "var(--text)" }}>
                            {fmt(p.value)}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Score breakdown */}
                  <div className="glass" style={{ padding: "28px" }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: "1.1rem", marginBottom: 20 }}>Score Breakdown</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      {[
                        { label: "Savings Rate", value: Math.min(savingsRate * 1.5, 40), max: 40, desc: `${pct(savingsRate)} of income saved` },
                        { label: "Expense Efficiency", value: Math.max(40 - (totalIncome > 0 ? totalExpenses / totalIncome * 100 * 0.4 : 40), 0), max: 40, desc: `${totalIncome > 0 ? pct(totalExpenses / totalIncome * 100) : "N/A"} expense ratio` },
                        { label: "Goal Completion", value: data.goals.length > 0 ? (data.goals.filter(g => g.saved >= g.target).length / data.goals.length) * 20 : 10, max: 20, desc: `${data.goals.filter(g => g.saved >= g.target).length}/${data.goals.length} goals achieved` },
                      ].map((item, i) => (
                        <div key={item.label}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <div>
                              <span style={{ fontWeight: 600, fontSize: ".875rem" }}>{item.label}</span>
                              <span style={{ color: "var(--muted)", fontSize: ".75rem", marginLeft: 10 }}>{item.desc}</span>
                            </div>
                            <span style={{ color: "var(--em)", fontWeight: 700, fontSize: ".875rem" }}>{Math.round(item.value)}/{item.max}</span>
                          </div>
                          <div style={{ height: 8, background: "rgba(255,255,255,.05)", borderRadius: 4, overflow: "hidden" }}>
                            <motion.div initial={{ width: 0 }} animate={{ width: `${(item.value / item.max) * 100}%` }}
                              transition={{ delay: i * .2, duration: 1 }}
                              style={{ height: "100%", background: "linear-gradient(90deg,var(--em2),var(--em3))", borderRadius: 4 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Charts */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div className="glass" style={{ padding: "24px" }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>Savings Growth</div>
                      <div style={{ height: 220 }}><Line data={lineData} options={chartOptions} /></div>
                    </div>
                    <div className="glass" style={{ padding: "24px" }}>
                      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 16 }}>Expense Breakdown</div>
                      <div style={{ height: 220 }}>{catData.labels.length > 0 ? <Pie data={catData} options={pieOptions} /> : <div style={{ color: "var(--muted)", textAlign: "center", paddingTop: 90 }}>No data</div>}</div>
                    </div>
                  </div>
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

// ─── App Root ────────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState(() => (load(USER_KEY) ? "dashboard" : "landing"));
  const [user, setUser] = useState(() => load(USER_KEY));

  const handleAuth = (userData) => { save(USER_KEY, userData); setUser(userData); setView("dashboard"); };
  const handleLogout = () => { localStorage.removeItem(USER_KEY); setView("landing"); };

  return (
    <>
      <style>{CSS}</style>
      <AnimatePresence mode="wait">
        {view === "landing" && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LandingPage onEnter={() => setView("auth")} />
          </motion.div>
        )}
        {view === "auth" && (
          <motion.div key="auth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AuthPage onAuth={handleAuth} />
          </motion.div>
        )}
        {view === "dashboard" && (
          <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Dashboard user={user} onLogout={handleLogout} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
