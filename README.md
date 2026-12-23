# TaxWise AI — Indian Income Tax Planning & Optimisation System

An AI-powered Indian income tax planning and optimisation web application built for **FY 2025–26 (AY 2026–27)** and **FY 2024–25 (AY 2025–26)**. It automates slab-rate tax computation, compares the Old and New Tax Regimes, analyses deduction opportunities, provides multilingual NLP tax guidance (English, Telugu, and Hindi), and supports cloud-saved scenarios and financial reporting.

## Live Demo

- **Working Frontend URL:** [https://ais-pre-qtd4qjfujsq7ipours5rrr-1036438866340.asia-northeast1.run.app](https://ais-pre-qtd4qjfujsq7ipours5rrr-1036438866340.asia-northeast1.run.app)

## Features

- **Fintech Dashboard & Regime Comparison:** Welcome hero banner, instant FY 2025–26 / FY 2024–25 switcher, 4 financial KPI cards, Old vs. New Tax Regime comparison charts, income distribution donut chart, deduction utilization summary, income-tax sensitivity curve, sample taxpayer profiles, and persistent recent calculation history.
- **Guided 5-Step Tax Calculator:** Step-by-step wizard covering (1) Personal & Financial Year details, (2) Income sources, (3) Eligible deductions with live statutory cap meters & HRA exemption calculator, (4) Plain-language 12-step deterministic tax calculation breakdown, and (5) Detailed regime comparison and verdict. Includes validation checks and warnings for NRIs and special-rate incomes.
- **Deduction Optimiser:** Interactive What-If sliders that preview live tax savings and regime flips across both regimes, plus a deduction headroom and tax-saved-per-rupee ROI matrix.
- **TaxWise AI Assistant (Multilingual NLP):** Structured pipeline combining query normalization, language detection, intent classification, deterministic tax engine context, server-side Gemini AI generation, and response validation:
  - Streaming multi-turn advisory chat in **English**, **Telugu / Tenglish**, and **Hindi / Hinglish** (`Auto-Detect` or manual selector)
  - **Simple Explanation Mode** toggle, typing indicator, **Clear Chat**, **Retry**, and local conversation persistence
  - Structured personalised tax optimisation reports with lock-in and governance notes
  - Plain-English natural language income & deduction parser with preview and one-click apply
- **Saved Scenarios & Financial Reports:** Google Sign-In with Firebase Authentication, private per-user Firestore persistence for multi-year scenarios, printable A4 PDF reports, CSV worksheets, and JSON backups.
- **Multi-Year Tax Guide & Curriculum Reference:** Side-by-side FY 2025–26 and FY 2024–25 New Regime slabs, Old Regime slabs, statutory deduction limits, marginal relief worked example, special-rate/NRI exclusion notice, and mapping to the five curriculum objectives.

## Multi-Year Tax Highlights Implemented

| Provision | New Regime (FY 2025–26) | New Regime (FY 2024–25) | Old Regime (Both Years) |
| :--- | :--- | :--- | :--- |
| Standard Deduction (Salaried / Pensioner) | ₹75,000 | ₹75,000 | ₹50,000 |
| Rebate u/s 87A | Up to ₹60,000 (≤ ₹12,00,000) | Up to ₹25,000 (≤ ₹7,00,000) | Up to ₹12,500 (≤ ₹5,00,000) |
| Marginal Relief (87A) | Applied above ₹12,00,000 | Applied above ₹7,00,000 | Not applicable |
| Employer NPS u/s 80CCD(2) | Up to 14% of Basic | Up to 14% of Basic | Up to 10% (Pvt) / 14% (Govt) |
| Chapter VI-A & HRA / 24(b) | Not applicable | Not applicable | Supported with statutory caps |
| Maximum Surcharge | 25% | 25% | 37% |
| Health & Education Cess | 4% | 4% | 4% |

## Curriculum Alignment

1. **Understand Indian Tax Planning Concepts:** Multi-year slab comparison tables, regime rules, and deduction reference guide.
2. **Analyze Income and Deduction Requirements:** Guided calculator with statutory cap validation, NRI/special-rate notices, and NLP profile parsing.
3. **Apply Tax Calculation and Web Development Concepts:** Deterministic TypeScript tax engine paired with an Express API backend, React frontend, and cloud persistence.
4. **Evaluate Tax Optimisation and AI Recommendations:** What-If simulator, breakeven finder, ROI matrix, multilingual NLP assistant, and transparent AI recommendation rationale.
5. **Create an AI-Powered Tax Planning Application:** End-to-end integration of tax computation, AI advisory, authentication, privacy-first governance, and financial reporting.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Express (`server.ts`) with server-side `@google/genai` Interactions API and security/cache headers
- **Authentication & Database:** Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened security rules (`firestore.rules`)
- **Testing:** Automated TypeScript test suites via `tsx` (`tests/taxEngine.test.ts` and `tests/nlpPipeline.test.ts`)

## Local Development & Testing

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` and `APP_URL`.
3. Ensure `firebase-applet-config.json` is configured for your Firebase project.
4. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```
5. Run automated tests, type-check, and build for production:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Privacy & Disclaimer

Only anonymized numerical tax figures are sent to the AI advisory endpoints—never names, emails, PAN, or Aadhaar details. Special-rate capital gains (Sec 111A/112/112A), virtual digital assets (Sec 115BBH), lottery winnings, and DTAA relief are flagged rather than auto-computed. All tax computations and recommendations are educational estimates and should be verified with Form 16/AIS and a qualified Chartered Accountant before filing an Income Tax Return.
