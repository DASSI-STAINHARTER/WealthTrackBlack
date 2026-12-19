# WealthTrack Black

A personal finance dashboard: track income and expenses, set savings goals and see where your money goes.

**Live demo:** https://wealth-track-black.vercel.app

![Dashboard](screenshot.jpg)

The login is a demo. Any email and password will work, the password is never stored, and your data stays in your own browser.

## Features

- **Overview** - monthly income, expenses and net savings, compared with last month
- **Wealth Score** - a 0-100 score based on savings rate, expense ratio and completed goals
- **Smart alerts** - low savings rate, high spending and achieved goals
- **Goals** - create savings goals and track progress
- **Insights** - savings projection for 1 to 10 years, and a score breakdown
- **Charts** - six-month savings trend and spending by category

## Tech

React 19, Vite, Chart.js, Framer Motion. Data is saved in the browser with `localStorage`; there is no backend.

## Run locally

Requires Node.js 20.19 or newer.

```bash
git clone https://github.com/DASSI-STAINHARTER/WealthTrackBlack.git
cd WealthTrackBlack
npm install
npm run dev
```

## Project structure

```
src/
  App.jsx     components, calculations and storage
  index.css   base styles
  main.jsx    entry point
```
