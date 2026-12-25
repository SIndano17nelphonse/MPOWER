# MPowerBooks — Source Handoff

React + TypeScript + Vite + Tailwind CSS + Electron accounting desktop & web application.

## Prerequisites
- Node.js 20+ (https://nodejs.org)

## Setup & Run
`ash
npm install
`

### Web Development Mode
`ash
npm run dev
`

### Desktop Mode (Electron)
`ash
npm run electron:dev
`

### Production Builds
- Web bundle (dist/): 
pm run build
- Windows NSIS Installer (.exe): 
pm run build:installer
- macOS Universal Installer (.dmg — must be run on macOS): 
pm run build:mac

## Architecture Notes
- src/engine/ledgerEngine.ts: Deterministic double-entry accounting engine, Trial Balance, P&L, Balance Sheet, and VAT201/TVA calculators.
- src/engine/coaTemplates.ts: South Africa (IFRS for SMEs) & DRC (SYSCOHADA) Chart of Accounts templates.
- src/context/AppContext.tsx: Application state, Electron local file DB persistence (userData/mpowerbooks-db.json), and browser localStorage fallback.
- electron/main.cjs & electron/preload.cjs: Electron desktop window, PDF export, CSV save dialogs, and local JSON file DB IPC handlers.
