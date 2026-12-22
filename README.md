# Tax Saving Assistant — FY 2025–26

An AI-powered Indian income tax planning and optimisation web application built for Financial Year 2025–26 (Assessment Year 2026–27). It automates tax computation, compares the Old and New Tax Regimes under Union Budget 2025 rules, analyses deduction opportunities, provides personalised AI advisory, and supports saved scenarios and financial reporting.

## Live Demo

- **Frontend URL:** https://ais-pre-qtd4qjfujsq7ipours5rrr-1036438866340.asia-northeast1.run.app

## Features

- **Tax Overview & Regime Comparison:** Instant Old vs. New Tax Regime summary, KPI breakdown, grouped comparison chart, income-vs-tax sensitivity curve, and ready-to-load sample taxpayer profiles.
- **Income & Deduction Calculator:** Supports salary, pension, interest, rental, business, and other slab-rate income, live HRA exemption calculation, statutory cap meters (80C, 80CCD(1B), 80CCD(2), 80D, 24(b), 80E, 80G, 80TTA/80TTB, Professional Tax), breakeven deduction meter, and slab-by-slab tax math including Section 87A rebate, marginal relief, surcharge, and 4% Health & Education Cess.
- **Deduction Optimiser:** Interactive What-If sliders that preview live tax savings and regime flips across both regimes, plus a deduction headroom and tax-saved-per-rupee ROI matrix.
- **AI Tax Advisor:** Server-side Gemini AI integration offering:
  - Streaming multi-turn advisory chat grounded in anonymized tax figures
  - Structured personalised tax optimisation reports with lock-in and governance notes
  - Plain-English natural language income & deduction parser with preview and one-click apply
- **Saved Scenarios & Financial Reports:** Google Sign-In with Firebase Authentication, private per-user Firestore persistence for saved FY 2025–26 scenarios, printable A4 PDF reports, CSV worksheets, and JSON backups.
- **Tax Guide & Curriculum Reference:** FY 2025–26 slab tables, statutory deduction limits, marginal relief worked example, and mapping to the five project curriculum objectives.

## FY 2025–26 Tax Highlights Implemented

| Provision | New Tax Regime (Default) | Old Tax Regime (Optional) |
| :--- | :--- | :--- |
| Standard Deduction (Salaried / Pensioner) | ₹75,000 | ₹50,000 |
| Rebate u/s 87A | Up to ₹60,000 (taxable income ≤ ₹12,00,000) | Up to ₹12,500 (taxable income ≤ ₹5,00,000) |
| Marginal Relief (87A) | Applied above ₹12,00,000 | Not applicable |
| Employer NPS u/s 80CCD(2) | Up to 14% of Basic Salary | Up to 10% (Private) / 14% (Govt) of Basic |
| Chapter VI-A & HRA / 24(b) | Not applicable | Supported with statutory caps |
| Maximum Surcharge | 25% | 37% |
| Health & Education Cess | 4% | 4% |

## Curriculum Alignment

1. **Understand Indian Tax Planning Concepts:** Slab comparison tables, regime rules, and deduction reference guide.
2. **Analyze Income and Deduction Requirements:** Structured calculator with statutory cap validation and NLP profile parsing.
3. **Apply Tax Calculation and Web Development Concepts:** Deterministic TypeScript tax engine paired with an Express API backend, React frontend, and cloud persistence.
4. **Evaluate Tax Optimisation and AI Recommendations:** What-If simulator, breakeven finder, ROI matrix, and transparent AI recommendation rationale.
5. **Create an AI-Powered Tax Planning Application:** End-to-end integration of tax computation, AI advisory, authentication, privacy-first governance, and financial reporting.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Express (`server.ts`) with server-side `@google/genai` Interactions API
- **Authentication & Database:** Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened security rules (`firestore.rules`)

## Local Development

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
5. Build and type-check for production:
   ```bash
   npm run lint
   npm run build
   ```

## Privacy & Disclaimer

Only anonymized numerical tax figures are sent to the AI advisory endpoints—never names, emails, PAN, or Aadhaar details. All tax computations and recommendations are educational estimates for FY 2025–26 and should be verified with Form 16/AIS and a qualified Chartered Accountant before filing an Income Tax Return.
