# ⚡ REELSHOTULU — 3D Cinematic Storytelling Website & Studio Admin OS

**Shoot • Edit • Create — Hyderabad**  
*"Let's Turn Your Moments Into Timeless Memories!"*

A 3D storytelling web experience built for **Reelshotulu** using **React, TypeScript, Three.js, Tailwind CSS, Express**, and **Vercel Serverless Functions (`/api/*`)** — complete with a live **Studio Admin Panel (`/admin`)** to manage every section, reel, service storyboard, package, client testimonial, and incoming booking inquiry.

---

## ✨ Highlights

- **Continuous Scroll-Choreographed 3D Cinema Stage (Three.js)**: Dual iPhone Pro triple-lens cinema rig, glowing crimson lightning bolt, hinged 3D clapperboard that snaps shut on scroll, sweeping 3D vertical reel filmstrip helix, and volumetric studio bokeh.
- **6-Act Narrative Customer Experience**:
  1. **Act I — The Spark**: Editorial Hero + floating 3D 9:16 Director's Monitor + live metrics.
  2. **Act II — The Shoot**: Interactive Services Storyboard covering all 10 Event Coverage + 3 Digital Services with a live 3-Act Director's Storyboard preview.
  3. **Act III — The Cut**: True 3D perspective 9:16 Vertical Reel Vault + Cinema Player Modal + interactive **Raw Log vs. Final Graded Cut** Editing Bay & NLE Timeline.
  4. **Act IV — The Craft**: `SHOOT • EDIT • CREATE` pillars + transparent Production Packages.
  5. **Act V — The Applause**: Client Stories + interactive **3D Spinning Digital Business Card** (modeled after the real Reelshotulu card and dynamically synced with Admin!).
  6. **Act VI — Action**: Production Call Sheet booking form (syncs straight to Admin Inbox) + one-tap pre-filled WhatsApp booking.
- **Studio Admin OS (`/admin`)**:
  - Passcode-protected login (default: `reelshotulu2026`, changeable in Settings or `ADMIN_PASSWORD` env var).
  - Manage Brand/Hero, Reels (upload posters/videos or paste Instagram/YouTube links), Services & 3-Beat Storyboards, Packages, Testimonials, Bookings Inbox, and ON/OFF Section Visibility toggles.

---

## 💻 Run Locally

```bash
npm install
npm run dev
```

- **Customer Website**: `http://localhost:5173`
- **Admin Control Room**: `http://localhost:5173/admin`
- **Local Studio API**: `http://localhost:4000` (persists to `server/data/` and handles local file uploads to `server/uploads/`)

---

## 🚀 Deploy to GitHub & Vercel (1-Click Ready)

This project includes `vercel.json` and Vercel Serverless Functions in `/api/` (`site.js`, `bookings.js`, `auth.js`, `upload.js`) so it deploys directly from GitHub to Vercel with zero config changes!

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Launch Reelshotulu 3D Storytelling Website & Studio Admin"
   git branch -M main
   git remote add origin https://github.com/<your-username>/reelshotulu.git
   git push -u origin main
   ```
2. **Import into Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repo.
   - Vercel automatically uses Vite + `vercel.json` (`buildCommand: npm run build`, `outputDirectory: dist`, plus `/api/*` serverless routes).
3. **Enable Permanent Admin Sync via GitHub Token (No Extra Database Needed!)**:
   - In GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - Choose **Only select repositories → `reelshotulu`**, and under **Repository permissions** set **Contents: Read and write**.
   - In Vercel → **Settings → Environment Variables**, add:
     - `GITHUB_TOKEN` = your generated fine-grained token
     - `GITHUB_REPO` = `pjaswanthreddy1-hash/reelshotulu`
     - `GITHUB_BRANCH` = `main`
     - `ADMIN_PASSWORD` = your brother's chosen Admin passcode
     - `AUTH_SECRET` = any random 32+ character secret
   - Redeploy — now every Admin edit, booking inquiry, and uploaded media file saves directly into `cms-data/` & `cms-media/` in your GitHub repo (`[skip ci]` so it goes live immediately without wasting Vercel build minutes)!
