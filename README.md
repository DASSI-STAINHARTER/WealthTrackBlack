# WealthTrack Black 🖤

> Financial Control. Elevated.

A premium financial intelligence dashboard for ambitious young professionals. Built with a luxury fintech aesthetic — ultra-dark UI, emerald accents, glassmorphism, and smooth Framer Motion animations.

---

## ✦ Features

| Feature | Description |
|---|---|
| **Landing Page** | Premium hero, feature showcase, pricing tiers, footer |
| **Auth System** | Firebase-ready email/password auth with protected routes |
| **Dashboard** | Income + expense tracking with category system |
| **Wealth Score™** | Proprietary algorithm (savings rate + expense ratio + goals) |
| **Smart Alerts** | Conditional logic for overspending, high savings, goal milestones |
| **Wealth Projection** | Future savings forecast based on monthly average |
| **Data Visualization** | Line chart (growth), Pie/Doughnut (categories) via Chart.js |
| **Goals Engine** | Create goals, track progress, auto % calculation |

---

## 🗂 Full File Structure

```
wealthtrack-black/
├── public/
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   ├── GlowOrb.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── WealthScoreRing.jsx
│   │   │   ├── AlertBanner.jsx
│   │   │   └── GoalCard.jsx
│   │   ├── charts/
│   │   │   ├── SavingsLineChart.jsx
│   │   │   └── CategoryPieChart.jsx
│   │   ├── layout/
│   │   │   ├── Sidebar.jsx
│   │   │   └── DashboardShell.jsx
│   │   └── pages/
│   │       ├── LandingPage.jsx
│   │       ├── AuthPage.jsx
│   │       ├── OverviewTab.jsx
│   │       ├── IncomeTab.jsx
│   │       ├── ExpensesTab.jsx
│   │       ├── GoalsTab.jsx
│   │       └── InsightsTab.jsx
│   ├── hooks/
│   │   ├── useFinancialData.js
│   │   ├── useWealthScore.js
│   │   └── useAlerts.js
│   ├── utils/
│   │   ├── calculations.js
│   │   ├── formatters.js
│   │   └── constants.js
│   ├── lib/
│   │   └── firebase.js
│   ├── styles/
│   │   └── globals.css
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── tailwind.config.js
├── vite.config.js
├── vercel.json
└── package.json
```

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/yourname/wealthtrack-black
cd wealthtrack-black
npm install
```

### 2. Set Up Firebase

Create a project at [firebase.google.com](https://firebase.google.com):
1. Enable **Authentication** → Email/Password
2. Enable **Firestore Database**
3. Copy your config

Create `.env.local`:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 3. Configure Firebase (`src/lib/firebase.js`)

```js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### 4. Run Locally

```bash
npm run dev
# → http://localhost:5173
```

---

## 📦 Dependencies

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "framer-motion": "^10.16.0",
    "chart.js": "^4.4.0",
    "react-chartjs-2": "^5.2.0",
    "firebase": "^10.5.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.1.0",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.31",
    "tailwindcss": "^3.3.0",
    "vite": "^4.5.0"
  }
}
```

---

## ☁️ Deploy to Vercel

### Option A: Vercel CLI

```bash
npm install -g vercel
vercel login
vercel --prod
```

Add your environment variables in the Vercel dashboard under **Settings → Environment Variables**.

### Option B: GitHub + Vercel UI

1. Push repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repo
4. Add environment variables
5. Click **Deploy** ✓

### `vercel.json`

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## 🎨 Design System

| Token | Value | Usage |
|---|---|---|
| `--bg` | `#0a0a0a` | Page background |
| `--bg2` | `#111111` | Sidebar |
| `--bg3` | `#161616` | Card background |
| `--em` | `#10b981` | Primary emerald accent |
| `--em2` | `#059669` | Darker emerald |
| `--em3` | `#34d399` | Lighter emerald |
| `--border` | `rgba(16,185,129,.15)` | Card borders |
| `--muted` | `#6b7280` | Secondary text |

**Fonts:** Syne (headings, UI) + DM Sans (body)

---

## 💡 Wealth Score™ Algorithm

```js
function calcWealthScore(income, expenses, goals) {
  const savingsRate = ((income - expenses) / income) * 100;
  const expenseRatio = (expenses / income) * 100;
  const goalCompletion = (completedGoals / totalGoals) * 100;

  let score = 0;
  score += Math.min(savingsRate * 1.5, 40);   // Max 40 pts
  score += Math.max(40 - expenseRatio * 0.4, 0); // Max 40 pts
  score += goalCompletion * 0.2;              // Max 20 pts

  return Math.min(Math.round(score), 100);
}
```

---

## 📄 License

MIT © 2025 WealthTrack Black
