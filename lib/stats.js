// Collects one user's GitHub activity for one calendar year and turns it into "wrapped" stats.

const QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login name avatarUrl createdAt bio
    followers { totalCount }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
      commitContributionsByRepository(maxRepositories: 25) {
        contributions { totalCount }
        repository {
          nameWithOwner url stargazerCount isPrivate
          primaryLanguage { name color }
        }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false,
                 orderBy: { field: STARGAZERS, direction: DESC }) {
      nodes { name stargazerCount createdAt primaryLanguage { name color } }
    }
  }
}`;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export class StatsError extends Error {
  constructor(message, status = 500) { super(message); this.status = status; }
}

async function graphql(token, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'git-wrapped-2026',
    },
    body: JSON.stringify({ query: QUERY, variables }),
  });
  if (res.status === 401) throw new StatsError('GitHub token is missing or invalid', 500);
  if (!res.ok) throw new StatsError(`GitHub API error (${res.status})`, 502);
  const body = await res.json();
  if (body.errors?.some((e) => e.type === 'NOT_FOUND')) throw new StatsError('User not found', 404);
  if (body.errors) throw new StatsError(body.errors[0].message, 502);
  if (!body.data?.user) throw new StatsError('User not found', 404);
  return body.data.user;
}

function streaks(days) {
  let longest = { length: 0, start: null, end: null };
  let run = 0, runStart = null;
  for (const d of days) {
    if (d.contributionCount > 0) {
      if (run === 0) runStart = d.date;
      run++;
      if (run > longest.length) longest = { length: run, start: runStart, end: d.date };
    } else run = 0;
  }
  // Current streak: counted back from the last day; today with zero does not break it yet.
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return { longest, current };
}

function archetype(s) {
  const { commits, pullRequests, issues, reviews } = s.totals;
  const night = s.weekendShare;
  if (s.totals.contributions === 0) return { name: 'The Lurker', blurb: 'Watching. Waiting. Starring things quietly.' };
  if (reviews > commits * 0.5 && reviews > 20) return { name: 'The Gatekeeper', blurb: 'No PR merges without your blessing.' };
  if (pullRequests > commits * 0.3 && pullRequests > 15) return { name: 'The Collaborator', blurb: 'You ship through pull requests, not pushes.' };
  if (issues > pullRequests && issues > 15) return { name: 'The Bug Hunter', blurb: 'You find what others miss — and file it.' };
  if (s.streaks.longest.length >= 30) return { name: 'The Machine', blurb: 'Consistency is your superpower.' };
  if (night > 0.35) return { name: 'The Weekend Warrior', blurb: 'Saturdays are for shipping.' };
  if (s.newRepos >= 10) return { name: 'The Architect', blurb: 'So many ideas, so many repos.' };
  if (s.peakDay.count >= 40) return { name: 'The Sprinter', blurb: 'You code in explosive bursts.' };
  return { name: 'The Craftsperson', blurb: 'Steady, thoughtful, and always building.' };
}

export async function getStats(token, username, year) {
  const now = new Date();
  const from = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  if (from > now) throw new StatsError('That year has not started yet', 400);
  const to = end < now ? end : now;

  const u = await graphql(token, { login: username, from: from.toISOString(), to: to.toISOString() });
  const cc = u.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays)
    .filter((d) => d.date.startsWith(String(year)));

  const byWeekday = Array(7).fill(0);
  const byMonth = Array(12).fill(0);
  let peakDay = { date: null, count: 0 }, activeDays = 0, weekend = 0;
  for (const d of days) {
    byWeekday[d.weekday] += d.contributionCount;
    byMonth[Number(d.date.slice(5, 7)) - 1] += d.contributionCount;
    if (d.contributionCount > 0) activeDays++;
    if (d.weekday === 0 || d.weekday === 6) weekend += d.contributionCount;
    if (d.contributionCount > peakDay.count) peakDay = { date: d.date, count: d.contributionCount };
  }
  const total = cc.contributionCalendar.totalContributions;
  const bestWeekday = byWeekday.indexOf(Math.max(...byWeekday));
  const bestMonth = byMonth.indexOf(Math.max(...byMonth));

  // Languages: weighted by commits in each repo; fallback to own repos' main languages.
  const langs = new Map();
  const add = (l, n) => {
    if (!l) return;
    const cur = langs.get(l.name) || { name: l.name, color: l.color || '#888', weight: 0 };
    cur.weight += n; langs.set(l.name, cur);
  };
  const repoContribs = cc.commitContributionsByRepository;
  const commitSum = repoContribs.reduce((a, r) => a + r.contributions.totalCount, 0);
  if (commitSum >= 3) repoContribs.forEach((r) => add(r.repository.primaryLanguage, r.contributions.totalCount));
  else u.repositories.nodes.forEach((r) => add(r.primaryLanguage, 1));
  const langTotal = [...langs.values()].reduce((a, l) => a + l.weight, 0) || 1;
  const topLanguages = [...langs.values()].sort((a, b) => b.weight - a.weight).slice(0, 5)
    .map((l) => ({ name: l.name, color: l.color, percent: Math.round((l.weight / langTotal) * 100) }));

  const topRepos = repoContribs.filter((r) => !r.repository.isPrivate).slice(0, 5).map((r) => ({
    name: r.repository.nameWithOwner,
    url: r.repository.url,
    stars: r.repository.stargazerCount,
    commits: r.contributions.totalCount,
    language: r.repository.primaryLanguage?.name ?? null,
  }));

  const newRepos = u.repositories.nodes.filter((r) => r.createdAt.startsWith(String(year))).length;

  const stats = {
    user: {
      login: u.login, name: u.name || u.login, avatarUrl: u.avatarUrl,
      followers: u.followers.totalCount, memberSince: Number(u.createdAt.slice(0, 4)),
    },
    year,
    range: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) },
    totals: {
      contributions: total,
      commits: cc.totalCommitContributions,
      pullRequests: cc.totalPullRequestContributions,
      issues: cc.totalIssueContributions,
      reviews: cc.totalPullRequestReviewContributions,
      reposCreated: cc.totalRepositoryContributions,
      private: cc.restrictedContributionsCount,
    },
    activeDays,
    daysInRange: days.length,
    streaks: streaks(days),
    peakDay,
    bestWeekday: WEEKDAYS[bestWeekday],
    bestMonth: MONTHS[bestMonth],
    weekendShare: total ? +(weekend / total).toFixed(2) : 0,
    byWeekday: WEEKDAYS.map((name, i) => ({ name: name.slice(0, 3), count: byWeekday[i] })),
    byMonth: MONTHS.map((name, i) => ({ name, count: byMonth[i] })),
    calendar: days.map((d) => d.contributionCount),
    calendarStart: days[0]?.date ?? null,
    topLanguages,
    topRepos,
    newRepos,
    totalStars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0),
  };
  stats.archetype = archetype(stats);
  return stats;
}
