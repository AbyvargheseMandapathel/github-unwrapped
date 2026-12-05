// Postgres for money: sponsor slots, the payments ledger and processed webhook events.
// Set DATABASE_URL, e.g. postgres://wrapped:password@127.0.0.1:5432/wrapped
// Tables are created on first use, so there is no separate migration step.
import postgres from 'postgres';
import { AsyncLocalStorage } from 'node:async_hooks';

export const hasDb = () => Boolean(process.env.DATABASE_URL);

const g = globalThis.__wrappedDb ??= {};

export function sql() {
  if (!g.sql) g.sql = postgres(process.env.DATABASE_URL, { max: 5, idle_timeout: 30, onnotice: () => {} });
  return g.sql;
}

const SCHEMA = `
create table if not exists sponsor_slots (
  season      int      not null,
  n           smallint not null check (n between 1 and 8),
  status      text     not null default 'open' check (status in ('open','held','review','live')),
  payment_id  text     unique,
  details     jsonb    not null default '{}'::jsonb,  -- sponsor, email, contact, amounts, timestamps
  updated_at  timestamptz not null default now(),
  primary key (season, n)
);
create table if not exists payment_ledger (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  season      int  not null,
  type        text not null,          -- paid, approved, rejected, refunded, refund_failed, ...
  slot        smallint,
  payment_id  text,
  cents       int,
  details     jsonb not null default '{}'::jsonb
);
create index if not exists payment_ledger_payment on payment_ledger (payment_id);
-- Everyone who has unwrapped: feeds the sitemap of /u/<login> pages. Public GitHub data only.
create table if not exists profiles (
  login_key   text primary key,               -- lowercase login
  login       text not null,                  -- GitHub's casing, used in URLs
  years       int[] not null default '{}',    -- years they have unwrapped
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists profiles_last_seen on profiles (last_seen desc);
-- Leaderboard: the permanent copy of every score (Redis holds the fast ranking and can be rebuilt from this).
create table if not exists leaderboard (
  year        int     not null,
  login_key   text    not null,               -- lowercase login
  login       text    not null,
  score       real    not null,               -- 0-100
  parts       jsonb   not null default '{}'::jsonb,
  info        jsonb   not null default '{}'::jsonb,   -- name, avatar, archetype, top language, raw totals
  score_version smallint not null default 1,
  hidden      boolean not null default false, -- removed by request
  reached_at  timestamptz not null default now(),     -- when this score was first reached (tie-break)
  updated_at  timestamptz not null default now(),
  primary key (year, login_key)
);
create index if not exists leaderboard_rank on leaderboard (year, score desc, reached_at);
create table if not exists webhook_events (
  id    text primary key,             -- webhook-id header: a repeated delivery is skipped
  type  text,
  at    timestamptz not null default now()
);
`;

/** Create tables once per process. */
export function ready() {
  g.ready ??= sql().unsafe(SCHEMA).catch((e) => { g.ready = null; throw e; });
  return g.ready;
}

// The transaction of the current request, so helpers deep in the call stack use it.
const als = g.als ??= new AsyncLocalStorage();
export const tx = () => als.getStore() || sql();

/** Run fn in one transaction; nested calls join the outer one. */
export async function transaction(fn) {
  if (als.getStore()) return fn(als.getStore());
  await ready();
  return sql().begin((t) => als.run(t, () => fn(t)));
}
