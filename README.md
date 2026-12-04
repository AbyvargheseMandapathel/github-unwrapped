# 🎁 Git Wrapped 2026

**Live at [gitwrapped.site](https://gitwrapped.site)**

**Your year on GitHub, unwrapped.** You get an animated, story-style recap of your contributions, streaks, languages and developer archetype, plus a JSON API and an SVG card you can share.

- ⚡ **Next.js App Router.** React components, route handlers for the API and `next/font`. No other dependencies.
- 🌗 **Black and white themes.** Switch with one click; your choice is remembered.
- 👥 **Developer wall.** A live count of everyone who has unwrapped, with their avatars.
- 🎬 **Story UI.** 11 animated full-screen slides that you tap or swipe through, like Instagram stories.
- 📊 **Detailed stats.** Streaks, your busiest day, your strongest weekday, monthly trends, top languages and top repositories.
- 🧬 **Developer archetype.** Find out if you're *The On-Call Hero*, *The Staff Engineer*, *The Side-Project Founder* or another dev-team classic.
- 🖼️ **Share card.** A 1200×630 SVG you can download, embed in a README or use as an og:image.

---

## Table of contents

- [Quick start](#quick-start)
- [Creating a GitHub token](#creating-a-github-token)
- [Usage](#usage)
- [API reference](#api-reference)
- [Developer archetypes](#developer-archetypes)
- [Configuration](#configuration)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Quick start

You need **Node.js 20.9 or newer**.

```bash
# 1. Install
npm install

# 2. Add your GitHub token (see below)
echo GITHUB_TOKEN=ghp_yourTokenHere > .env.local

# 3. Run in development
npm run dev
```

Open **http://localhost:3000**, enter a GitHub username and click **See my year**.

For production:

```bash
npm run build
npm start
```

---

## Creating a GitHub token

The app calls GitHub's GraphQL API, and that API requires a token.

1. Go to **[github.com/settings/tokens/new](https://github.com/settings/tokens/new)**. This is the page for a personal access token (classic).
2. Under **Note**, enter `git-wrapped`.
3. Choose an **Expiration**.
4. Tick these scopes:
   - `public_repo`, in the **repo** section
   - `read:user`, in the **user** section
5. Click **Generate token** and copy it straight away. GitHub only shows it once.
6. Create a `.env.local` file in the project root:

   ```env
   GITHUB_TOKEN=ghp_yourTokenHere
   ```

To check the setup, open http://localhost:3000/api/health. It should show `{"ok":true,"token":true}`.

> 🔒 **Never commit `.env.local`.** Add it to `.gitignore`.

---

## Usage

### In the browser

| Action | Control |
|---|---|
| Next slide | Tap the right side, or press `→` or `Space` |
| Previous slide | Tap the left side, or press `←` |
| Close the story | `×` or `Esc` |

Slides advance on their own every 6.5 seconds.

**Links you can share:** `https://gitwrapped.site/u/octocat` is that user's public, indexable page (`?y=2025` for past years); `/?u=octocat&y=2026` opens straight into their story.

### The slides

1. Intro
2. Total contributions
3. Breakdown: commits, PRs, issues and reviews
4. Heatmap of the year and the busiest day
5. Longest and current streak
6. Weekly rhythm and weekend share
7. Month by month
8. Top languages
9. Top repositories
10. Developer archetype
11. Share card, with download and copy-link buttons

---

## API reference

Every endpoint supports CORS and answers GET requests.

### `GET /api/stats`

Returns all stats as JSON.

| Param | Required | Description |
|---|---|---|
| `username` | ✅ | GitHub username |
| `year` | ❌ | A year from 2008 to the current year. Defaults to the current year. |

```bash
curl "http://localhost:3000/api/stats?username=octocat&year=2026"
```

<details>
<summary>Example response</summary>

```json
{
  "user": { "login": "octocat", "name": "The Octocat", "avatarUrl": "…", "followers": 1200, "memberSince": 2011 },
  "year": 2026,
  "range": { "from": "2026-01-01", "to": "2026-12-04" },
  "totals": {
    "contributions": 1342, "commits": 1020, "pullRequests": 84,
    "issues": 31, "reviews": 112, "reposCreated": 6, "private": 0
  },
  "activeDays": 241,
  "daysInRange": 338,
  "streaks": {
    "longest": { "length": 37, "start": "2026-03-02", "end": "2026-04-07" },
    "current": 5
  },
  "peakDay": { "date": "2026-06-14", "count": 48 },
  "bestWeekday": "Tuesday",
  "bestMonth": "Jun",
  "weekendShare": 0.18,
  "byWeekday": [{ "name": "Sun", "count": 90 }, "…"],
  "byMonth": [{ "name": "Jan", "count": 101 }, "…"],
  "calendar": [0, 3, 5, "…one number per day"],
  "calendarStart": "2026-01-01",
  "topLanguages": [{ "name": "TypeScript", "color": "#3178c6", "percent": 54 }, "…"],
  "topRepos": [{ "name": "octocat/hello", "url": "…", "stars": 320, "commits": 410, "language": "TypeScript" }, "…"],
  "newRepos": 6,
  "totalStars": 4821,
  "archetype": { "name": "The On-Call Hero", "blurb": "Never offline. Pager in one hand, commit in the other." }
}
```
</details>

**Field notes**
- For the current year, every figure counts up to today.
- `topLanguages` is weighted by your commits in each repository. If you made fewer than 3 commits that year, it uses the main languages of your own repositories instead.
- `topRepos` only lists public repositories.
- `private` is the number of private contributions. It is only above zero if you turned on private contribution counts in your GitHub profile settings.

### `GET /api/card.svg`

Returns a 1200×630 SVG share card and takes the same parameters as `/api/stats`.

```md
![My 2026 on GitHub](https://gitwrapped.site/api/card.svg?username=octocat&year=2026)
```

### `GET /api/batch`

Stats for up to 20 users in one call: `/api/batch?usernames=torvalds,gaearon&year=2026`. The server asks GitHub for all of them in a single GraphQL request. Returns `{ year, results: { login: stats | { error, status } } }`. These lookups never appear on the wall.

### Caching

- Results are cached in memory and in Redis (`REDIS_URL`), so restarts and other servers do not refetch them. The current year stays fresh for 15 minutes; past years for 24 hours.
- When several requests ask for the same user at once, the server makes one GitHub call for all of them.
- If GitHub is down or rate-limits the app, the server returns a copy up to 7 days old instead of an error.
- A username that does not exist is remembered for 10 minutes.
- `/api/wall` sends an ETag, so a poll returns `304` when nothing has changed. The page polls every 20 s, and stops while the tab is hidden.

### `GET /api/wall`

The number of unique developers who have unwrapped, and the latest 20 of them.

```json
{ "count": 128, "latest": [{ "login": "octocat", "avatarUrl": "…" }] }
```

### `GET /api/health`

```json
{ "ok": true, "token": true }
```

### Errors

| Status | Meaning |
|---|---|
| `400` | The username or year is invalid |
| `404` | That GitHub user doesn't exist |
| `500` | The token is missing or invalid |
| `502` | GitHub's API returned an error or hit its rate limit |

Error responses look like `{ "error": "message" }`.

---

## Developer archetypes

The first rule that matches decides your archetype:

| Archetype | When it's assigned |
|---|---|
| 👀 **The Lurker** | No contributions that year |
| ☕ **The Staff Engineer** | More than 20 reviews, and reviews exceed 50% of commits |
| 🚀 **The 10x Teammate** | More than 15 PRs, and PRs exceed 30% of commits |
| 🐛 **The Bug Bounty Hunter** | More than 15 issues, and more issues than PRs |
| 📟 **The On-Call Hero** | A longest streak of 30 days or more |
| 🌙 **The Side-Project Founder** | More than 35% of contributions on weekends |
| 💡 **The Idea Guy** | 10 or more new repositories that year |
| 🍕 **The Hackathon Legend** | 40 or more contributions in a single day |
| 🧙 **The Senior Dev** | Everyone else |

To change the rules, edit `archetype()` in [`lib/stats.js`](lib/stats.js).

---

## Sponsor slots (Dodo Payments)

Each story has 8 numbered slides, and each slide can carry one sponsor for the season (the calendar year). Slots are sold one-time through [Dodo Payments](https://dodopayments.com). The first slot costs **$99**, and every slot taken raises the next one by **$100**, so the eighth costs $799.

**Setup**

1. In Dodo, create a **one-time** product (for example "Story slide sponsorship") and turn on **Pay What You Want** with a minimum price of $99. The server sets the real price at checkout.
2. Add a webhook pointing to `https://gitwrapped.site/api/sponsor/webhook`, subscribed to `payment.succeeded`, `payment.failed` and `payment.cancelled`.
3. Add these to `.env.local`:

```bash
DODO_API_KEY=...            # test or live API key
DODO_PRODUCT_ID=pdt_...     # the product from step 1
DODO_WEBHOOK_SECRET=whsec_...
DODO_ENV=test               # "live" when you go live
SITE_URL=https://gitwrapped.site   # where Dodo sends buyers back to; also used in email links
ADMIN_EMAIL=you@example.com    # gets "new sponsor" emails with Approve / Reject links
RESEND_API_KEY=re_...          # https://resend.com, for all sponsor emails
EMAIL_FROM="Git Wrapped <sponsors@gitwrapped.site>"  # a sender on a domain verified in Resend
REVIEW_SECRET=long-random-string  # signs the Approve / Reject links
```

**How a sale works**

- A buyer picks a free slide on `/sponsor` and fills in a brand name, website, optional tagline and email.
- The server reserves that slot for 15 minutes and opens a Dodo checkout at the current price.
- When Dodo reports `payment.succeeded`, the slot shows as sold and goes **into review**. You get an email with **Approve** and **Reject & refund** buttons, and the sponsor gets a "reserved, under review" email.
- **Approve** puts the card live on that slide. **Reject** refunds 90% through Dodo (a 10% processing fee is kept) and reopens the slot. With no decision, the sponsor goes live automatically after 48 hours.
- A failed or cancelled payment frees the slot at once, and a refund made in the Dodo dashboard reopens it too (subscribe the webhook to `refund.succeeded` and `refund.failed` as well).
- Every payment, approval, rejection and refund is appended to the Redis list `payments:<season>` (read it with `redis-cli LRANGE payments:2026 0 -1`).
- Slot state lives in the Redis key `slots:<season>`. Changes take a Redis lock, so two buyers can never get the same slide, even with several servers.

| Endpoint | What it does |
|---|---|
| `GET /api/sponsor/slots` | The 8 slots, who owns them, and the next price in cents |
| `POST /api/sponsor/checkout` | `{ slot, name, url, tagline?, email }` → `{ url }` of the Dodo checkout |
| `POST /api/sponsor/webhook` | Dodo events, verified with the Standard Webhooks signature |

## Configuration

Set these in `.env.local`, in `.env` or in the environment:

| Variable | Default | Description |
|---|---|---|
| `GITHUB_TOKEN` | — | **Required.** Your GitHub personal access token |
| `PORT` | `3000` | The port the server listens on |

Results are kept in memory for **10 minutes**, and the cache holds up to 500 entries. To change this, edit `CACHE_MS` in `lib/server.js`.

The developer wall is stored in Redis (`wall:*` keys).

---

## Project structure

```
├── app/
│   ├── layout.js            # Fonts, metadata, theme script
│   ├── page.js              # Landing page
│   ├── globals.css          # All styles, both themes
│   └── api/
│       ├── stats/route.js   # GET /api/stats
│       ├── card.svg/route.js# GET /api/card.svg
│       ├── wall/route.js    # GET /api/wall
│       └── health/route.js  # GET /api/health
├── components/
│   ├── Hero.jsx             # One-screen hero, search form, opens the story
│   ├── YearGrid.jsx         # The year spelled in contribution squares
│   ├── Wall.jsx             # Developer count and avatar rows
│   ├── Story.jsx            # The 11 story slides
│   ├── ThemeToggle.jsx      # Black / white switch
│   └── util.js              # Count-up and grow animations
├── lib/
│   ├── stats.js             # GitHub GraphQL query and stats calculations
│   ├── card.js              # SVG share card renderer
│   └── server.js            # Validation, cache, developer wall storage
└── .env.local               # Your token (not committed)
```

---

## How it works

1. **A single GraphQL request.** `lib/stats.js` fetches the user's contribution calendar, contribution totals, commits per repository and repositories in one call to GitHub, limited to the chosen year.
2. **Calculation.** Daily counts become streaks, weekday and month totals, the peak day and the weekend share. Languages are weighted by how many commits you made in each repository.
3. **Archetype.** Simple rules applied to your stats pick your type.
4. **Display.** The UI fetches `/api/stats` and builds the slides. The share card is the same data drawn as SVG on the server.

---

## Deployment

**Vercel**
1. Import the repository at vercel.com/new.
2. Add the `GITHUB_TOKEN` environment variable.
3. Deploy.

> All state lives in Redis (`lib/kv.js`). Set `REDIS_URL`; without it the app keeps data in memory only, which is fine for local dev but is lost on restart. Turn on Redis persistence (`appendonly yes`) on the VPS so payments and slots survive a reboot.

**Render, Railway or Fly.io**
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variable: `GITHUB_TOKEN`

**Your own server (VPS)**
```bash
npm install && npm run build
GITHUB_TOKEN=ghp_xxx PORT=8080 npm start
```
Use pm2 or systemd to keep it running, and put a reverse proxy such as nginx or Caddy in front for HTTPS.

> GitHub's rate limit for GraphQL is 5,000 points per hour per token. The built-in cache keeps a busy public deployment within that limit.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Server is missing GITHUB_TOKEN` | Check that `.env.local` is in the project root and contains `GITHUB_TOKEN=...` with no quotes. Then restart the server. |
| `GitHub token is missing or invalid` | The token has expired or was copied incorrectly. Create a new one. |
| `User not found` | Check the spelling of the username. |
| Everything shows 0 | The user may have no public activity that year. Try another year. |
| Next.js says your Node version is too old | Upgrade to Node 20.9 or newer and run `node -v` to confirm. |
| Port already in use | Run on another port, for example `PORT=4000 npm start`. |

---

## Credits

This project was inspired by [gabriel-pineda/git-wrapped-api](https://github.com/gabriel-pineda/git-wrapped-api) and rewritten from scratch with a new design and more stats.

## License

MIT

### Redis on the VPS (persistence and backups)

Redis holds the sponsor slots and the payments ledger, so it must survive reboots and be backed up.

1. **Persistence:** use [deploy/redis.conf](deploy/redis.conf) (append-only file synced every second, snapshots, local-only, password, no eviction). Restart Redis, then check with `redis-cli CONFIG GET appendonly`.
2. **Backups:** install [deploy/redis-backup.sh](deploy/redis-backup.sh) and run it daily from cron (instructions at the top of the file). It keeps 14 days of snapshots plus readable copies of `slots` and `payments`, and can rsync them to another machine with `REMOTE=`.
3. **Second record:** every payment, approval and refund also exists in the Dodo dashboard and in the admin emails, so the money history can be rebuilt even without Redis.

To restore: stop Redis, put the backup `dump.rdb` in the Redis `dir` (and move the `appendonlydir` aside), start Redis.

### Deploy on a VPS with Docker

Everything runs from [deploy/docker-compose.yml](deploy/docker-compose.yml): Caddy (automatic HTTPS) → 2 app replicas → Postgres (sponsor slots, payments ledger, webhook events) + Redis (stats cache, wall).

1. Point your domain at the VPS. Open only ports 22, 80 and 443 in the firewall.
2. `git clone` the repo, `cp .env.example .env`, and fill in `DOMAIN`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `GITHUB_TOKEN`, the Dodo, Resend and `ADMIN_EMAIL` values.
3. `docker compose -f deploy/docker-compose.yml up -d --build`
4. Nightly backups: add the cron line from the top of [deploy/backup.sh](deploy/backup.sh). Set `REMOTE=` so copies leave the VPS.

Update: `git pull && docker compose -f deploy/docker-compose.yml up -d --build`.
Database tables are created automatically on first use. Inspect money records with
`docker compose -f deploy/docker-compose.yml exec postgres psql -U wrapped -c "select * from payment_ledger order by at desc"`.
