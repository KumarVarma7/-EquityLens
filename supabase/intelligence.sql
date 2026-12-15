-- EquityLens financial-intelligence schema
-- Apply manually in the Supabase SQL editor. This migration is additive and non-destructive.

create table if not exists public.instruments (
  symbol text primary key,
  company_name text not null,
  provider_ticker text,
  isin text,
  sector text,
  industry text,
  exchange text not null default 'NSE',
  asset_type text not null default 'EQUITY',
  website text,
  investor_relations text,
  updated_at timestamptz not null default now()
);

create table if not exists public.index_constituents (
  index_code text not null default 'NIFTY50',
  symbol text not null references public.instruments(symbol) on delete cascade,
  index_weight numeric,
  effective_date date,
  last_verified_at timestamptz,
  primary key (index_code, symbol)
);

create table if not exists public.news_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_url text not null,
  source_type text not null,
  licensed boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.news_sources(id) on delete set null,
  deduplication_key text not null unique,
  headline text not null,
  summary text,
  article_url text,
  publication_at timestamptz,
  event_at timestamptz,
  relevance text not null default 'uncertain',
  categories text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.article_instruments (
  article_id uuid not null references public.news_articles(id) on delete cascade,
  symbol text not null references public.instruments(symbol) on delete cascade,
  match_method text not null,
  confidence numeric not null default 0 check (confidence between 0 and 1),
  primary key (article_id, symbol)
);

create table if not exists public.corporate_announcements (
  id uuid primary key default gen_random_uuid(),
  symbol text not null references public.instruments(symbol) on delete cascade,
  source_id uuid references public.news_sources(id) on delete set null,
  headline text not null,
  announcement_type text,
  publication_at timestamptz,
  event_at timestamptz,
  document_url text,
  source_url text,
  deduplication_key text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.company_projects (
  id uuid primary key default gen_random_uuid(),
  symbol text not null references public.instruments(symbol) on delete cascade,
  project_title text not null,
  status text,
  contract_description text,
  contract_value numeric,
  currency text,
  awarding_organisation text,
  project_location text,
  announcement_at timestamptz,
  completion_at timestamptz,
  source_url text,
  deduplication_key text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.corporate_events (
  id uuid primary key default gen_random_uuid(),
  symbol text not null references public.instruments(symbol) on delete cascade,
  event_type text not null,
  event_date date,
  confirmed boolean not null default false,
  source_url text,
  source_id uuid references public.news_sources(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.earnings_reports (
  id uuid primary key default gen_random_uuid(),
  symbol text not null references public.instruments(symbol) on delete cascade,
  reporting_period text not null,
  accounting_basis text not null default 'consolidated',
  revenue numeric,
  ebitda numeric,
  operating_profit numeric,
  net_profit numeric,
  eps numeric,
  source_url text,
  source_id uuid references public.news_sources(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.news_sentiment (
  article_id uuid primary key references public.news_articles(id) on delete cascade,
  classification text not null check (classification in ('positive','negative','neutral','mixed','insufficient_information')),
  confidence numeric not null default 0 check (confidence between 0 and 1),
  methodology text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.user_news_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_symbols text[] not null default '{}',
  enabled_categories text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.user_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text,
  alert_type text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, symbol, alert_type)
);

create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  headline text not null,
  body text,
  notification_type text,
  article_id uuid references public.news_articles(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.user_read_articles (
  user_id uuid not null references auth.users(id) on delete cascade,
  article_id uuid not null references public.news_articles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create index if not exists news_articles_publication_idx on public.news_articles(publication_at desc);
create index if not exists article_instruments_symbol_idx on public.article_instruments(symbol);
create index if not exists announcements_symbol_publication_idx on public.corporate_announcements(symbol, publication_at desc);
create index if not exists projects_symbol_announcement_idx on public.company_projects(symbol, announcement_at desc);
create index if not exists corporate_events_symbol_date_idx on public.corporate_events(symbol, event_date);
create index if not exists earnings_symbol_period_idx on public.earnings_reports(symbol, reporting_period);
create index if not exists user_notifications_user_read_idx on public.user_notifications(user_id, read_at);

alter table public.instruments enable row level security;
alter table public.index_constituents enable row level security;
alter table public.news_sources enable row level security;
alter table public.news_articles enable row level security;
alter table public.article_instruments enable row level security;
alter table public.corporate_announcements enable row level security;
alter table public.company_projects enable row level security;
alter table public.corporate_events enable row level security;
alter table public.earnings_reports enable row level security;
alter table public.news_sentiment enable row level security;
alter table public.user_news_preferences enable row level security;
alter table public.user_alerts enable row level security;
alter table public.user_notifications enable row level security;
alter table public.user_read_articles enable row level security;

create policy "public market records are readable" on public.instruments for select to anon, authenticated using (true);
create policy "public index constituents are readable" on public.index_constituents for select to anon, authenticated using (true);
create policy "public news sources are readable" on public.news_sources for select to anon, authenticated using (true);
create policy "public news articles are readable" on public.news_articles for select to anon, authenticated using (true);
create policy "public article instruments are readable" on public.article_instruments for select to anon, authenticated using (true);
create policy "public announcements are readable" on public.corporate_announcements for select to anon, authenticated using (true);
create policy "public projects are readable" on public.company_projects for select to anon, authenticated using (true);
create policy "public corporate events are readable" on public.corporate_events for select to anon, authenticated using (true);
create policy "public earnings are readable" on public.earnings_reports for select to anon, authenticated using (true);
create policy "public sentiment is readable" on public.news_sentiment for select to anon, authenticated using (true);

create policy "own news preferences" on public.user_news_preferences for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own alerts" on public.user_alerts for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notifications" on public.user_notifications for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own read articles" on public.user_read_articles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
