# ◈ Bug Bounty Recon Checklist v2.0

An interactive, terminal-style Bug Bounty Recon Checklist built with React.  
Track your recon progress across **5 tiers** with **44+ items**, commands, and notes.

![Recon Checklist Preview](https://img.shields.io/badge/Recon-Checklist%20v2.0-64ffda?style=for-the-badge&logo=github&logoColor=black)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

## ✨ Features

- ✅ **44+ checklist items** across 5 recon tiers
- 📋 **Commands & notes** for every item (expandable)
- 🔍 **Search** across all items and commands
- 📊 **Progress tracking** — overall + per-tier
- 💾 **Copy commands** with one click
- 🖥️ Terminal-style dark UI

---

## 📦 Tiers Covered

| Tier | Description |
|------|-------------|
| PRE-RECON | Scope setup, folder structure, API keys |
| TIER 1 — PASSIVE | Subdomain enum, CT logs, Shodan, GitHub secrets |
| TIER 2 — ACTIVE | DNS resolution, HTTP probing, port scanning, screenshots |
| TIER 3 — DEEP | JS analysis, API hunting, GraphQL, CORS, parameters |
| TIER 4 — AUTOMATION | Nuclei, gf patterns, change monitoring |
| TIER 5 — STRATEGY | Prioritization, threat modeling, handoff package |

---

## 🚀 Quick Start

### Option 1 — Run Locally (Recommended)

**Requirements:** Node.js 18+

```bash
# 1. Clone the repo
git clone https://github.com/kundan006/bug-bounty-recon-checklist.git
cd bug-bounty-recon-checklist

# 2. Create a React app and replace App.jsx
npx create-react-app recon-checklist
cd recon-checklist

# 3. Install Tailwind (optional, not required)
# Copy recon-checklist.jsx into src/App.jsx

cp ../recon-checklist.jsx src/App.jsx

# 4. Start the app
npm start
```

App will open at: **http://localhost:3000**

---

### Option 2 — Use on Claude.ai (Easiest)

1. Go to [claude.ai](https://claude.ai)
2. Upload the `recon-checklist.jsx` file
3. Ask Claude: *"Run this React component"*
4. Interactive checklist opens instantly ✅

---

### Option 3 — Use on StackBlitz (No install needed)

1. Go to [stackblitz.com/fork/react](https://stackblitz.com/fork/react)
2. Replace `App.js` content with `recon-checklist.jsx`
3. Live preview opens instantly ✅

---

### Option 4 — Use on CodeSandbox

1. Go to [codesandbox.io](https://codesandbox.io) → New Sandbox → React
2. Replace `App.js` with contents of `recon-checklist.jsx`
3. Done ✅

---

## 🛠️ Tech Stack

- **React 18** — UI framework
- **JetBrains Mono** — Terminal font
- **Syne** — Display font
- **Vanilla CSS-in-JS** — No external CSS framework needed

---

## 📁 File Structure

```
bug-bounty-recon-checklist/
├── recon-checklist.jsx   # Main component (all-in-one)
└── README.md             # This file
```

---

## 🤝 Contributing

Pull requests welcome! To add new recon items:

1. Fork the repo
2. Add items inside the `TIERS` array in `recon-checklist.jsx`
3. Submit a PR

---

## ⚠️ Disclaimer

This tool is for **authorized security testing and educational purposes only**.  
Always get proper written permission before performing any recon activities.

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

*Made for bug bounty hunters, pentesters, and security researchers.*
