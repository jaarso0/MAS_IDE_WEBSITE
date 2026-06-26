# MAS_IDE — Landing Page

The official marketing website for **MAS_IDE**, a local desktop environment that coordinates specialized autonomous developer agents to plan, architect, develop, test, and document production-ready codebases.

## Prerequisites

Make sure you have the following installed before you begin:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18 or higher | https://nodejs.org |
| npm | 9 or higher (comes with Node.js) | — |
| Git | any recent version | https://git-scm.com |

To check your versions:

```bash
node -v
npm -v
git --version
```

## Setup & Run

### 1. Clone the repository

```bash
git clone https://github.com/jaarso0/MAS_IDE_WEB.git
cd MAS_IDE_WEB
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

The site will be available at **http://localhost:5173** and will hot-reload on any file change.

## Build for Production

To generate an optimized static build:

```bash
npm run build
```

Output files will be placed in the `dist/` folder. You can preview the production build locally with:

```bash
npm run preview
```

## Project Structure

```
MAS_IDE_WEB/
├── public/              # Static assets (favicon, icons)
├── src/
│   ├── components/
│   │   └── KnowledgeGraphCanvas.tsx   # 60fps canvas graph visualizer
│   ├── App.tsx          # Main page component (all sections)
│   ├── index.css        # Global styles & design system
│   └── main.tsx         # React entry point
├── index.html
├── vite.config.ts
└── package.json
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local dev server with hot reload |
| `npm run build` | Build optimized production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint static analysis |

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** — build tool & dev server
- **CSS custom properties** — no external UI framework

## Live Demo

The embedded live demo in the site points to the MAS_IDE web interface hosted at:
`https://multiagentsystem-2tw5.onrender.com/`

> The demo server is hosted on Render's free tier and may take 30–60 seconds to wake up on first visit.
