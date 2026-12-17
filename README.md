
# CodeForge (CP-ZeroToHero) ⚔️

**The Ultimate Gamified Competitve Programming Training Platform.**

CodeForge turns your journey from "Newbie" to "Grandmaster" into an RPG. Track your XP, fight boss battles (hard problems), visualize algorithms, and get AI-powered mentoring without spoilers.

![Dashboard Preview](./public/landing-preview.png)

## 🚀 Key Features

### 1. The RPG Skill Tree (DAG) 🗺️
*   **Visual Roadmap:** Navigate a directed acyclic graph of CP topics (Binary Search → DP → Graphs).
*   **Progression:** Unlock new nodes by solving prerequisite problems.
*   **Boss Fights:** Clear "Boss Nodes" under time pressure to advance to the next sector.

### 2. The AI Dojo 🥋
*   **Code Surgeon:** Paste your broken code. The AI analyzes it and shows a "Diff View" of fixes without rewriting everything.
*   **Sensei Mode:** Stuck? Ask for a hint. The AI gently nudges you without spoiling the solution.
*   **Judge Watcher:** Real-time polling of Codeforces submissions.

### 3. Algorithm Studio 🎨
*   **Graph-O-Vision:** A CS-Academy style graph editor. Paste edge lists and see a **Static, Stable** force-directed layout.
*   **Array Animator:** Visualize sorting and searching algorithms step-by-step.
*   **Recursion Tree:** See the call stack of Fibonacci/DFS visually.

### 4. Flashback (The Ritual) 🕯️
*   **Spaced Repetition:** The app tracks your "Forgetting Curve".
*   **Daily Review:** You are prompted to re-solve problems 1 day, 3 days, and 1 week after solving them to ensure retention.

### 5. Mock Interviewer 🎙️
*   **Voice Mode:** A comprehensive mock interview simulation using Gemini.
*   **Live Coding:** Speak your thought process while coding in the shared editor.

### 6. Contest Calendar 🏆
*   **Aggregator:** See upcoming rounds from Codeforces, LeetCode, AtCoder, and CodeChef.
*   **Virtual Participation:** "Time Travel" to past contests and simulate them live.

### 7. The Neural Coach (New) 🧠
*   **Semantic Search:** Search for problems using natural language (e.g., "DP problems about grid paths").
*   **Omni-Platform:** Access a unified database of Codeforces, AtCoder, CSES, and CodeChef problems.
### 8. Security Sentinel 🛡️
*   **Login Alerts:** Automatically notifies users via email whenever a new login occurs.
*   **Device Tracking:** Logs the IP address and Device Type of the login event for transparency.
*   **Powered By:** Resend (Email API) + NextAuth Middleware.


---

## 🛠️ Tech Stack

*   **Framework:** Next.js 14 (App Router)
*   **Language:** TypeScript
*   **Styling:** Tailwind CSS + Framer Motion
*   **Database:** PostgreSQL (via Prisma ORM)
*   **Auth:** NextAuth (Google Provider)
*   **AI:** Groq SDK (Llama 3 70b)
*   **Visuals:** Vis.js (Graphs), React Flow (Skill Tree)

---

## ⚡ Getting Started

### Prerequisites
*   Node.js 18+
*   PostgreSQL Database

### Installation

1.  **Clone the repo**
    ```bash
    git clone https://github.com/yourusername/cp-zero-to-hero.git
    cd cp-zero-to-hero
    ```

2.  **Install dependencies**
    ```bash
    npm install
    # Note: If you face peer-dep issues with react-graph-vis:
    npm install --legacy-peer-deps
    ```

3.  **Setup Environment Variables**
    Create a `.env` file:
    ```env
    DATABASE_URL="postgresql://..."
    AUTH_SECRET="your-secret"
    GOOGLE_CLIENT_ID="..."
    GOOGLE_CLIENT_SECRET="..."
    GROQ_API_KEY="..."
    RESEND_API_KEY="re_..."
    NEXT_PUBLIC_SUPABASE_URL="..."
    NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
    ```

4.  **Run Database Migrations**
    ```bash
    npx prisma generate
    npx prisma db push
    ```

5.  **Start the Server**
    ```bash
    npm run dev
    ```

Visit `http://localhost:3000` and start your journey!

---

## 📂 Project Structure

```
/app
  /api          # Next.js API Routes (AI, Auth, Judge)
  /dashboard    # Main User Hub
  /dojo         # AI Mentorship Page
  /studio       # Algorithm Visualizers
  /guide        # User Manual
/components
  /features     # Complex Features (GraphVis, InterviewRoom)
  /layout       # Navbar, Sidebar
/lib
  /prisma       # DB Client
  /gemini       # AI Integration (Legacy)
  /groq         # AI Integration (Active)
```

---

## 🛡️ License

MIT. Build something great.

## Contest schedule checks

Run `node --test tests/contests.test.mjs` with Node 24. Tests use a fixed UTC clock and local provider fixtures. Estimated weekly slots are labeled (Est.) and may differ from published schedules.

## Execution worker

Use Node 24 and run `npm ci`, `npm test` and `npm run build`. The tests use
local fixtures. The app and worker share `REDIS_URL` and use the
`code-execution` queue. Set `SOCKET_URL` for the worker and
`NEXT_PUBLIC_SOCKET_URL` for the browser to the same Socket.IO service.

To process queued submissions, set `PISTON_API_URL` to the base URL of an
isolated Piston service you trust with submitted source and input. The worker
appends `/execute`. Run `npm run worker` separately from the web server.
Without this setting, queued jobs fail with a configuration message. The
existing Dojo judge also honors this setting and otherwise uses the public
Piston endpoint. Generated examples are provisional and the response names
the sample source. If neither source returns usable cases, the judge reports
a service error.
