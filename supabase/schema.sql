-- Optional cloud storage foundation; client integration not included.
create table if not exists public.workspace_state (user_id uuid primary key references auth.users(id) on delete cascade, state jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
alter table public.workspace_state enable row level security;
create policy "own workspace" on public.workspace_state for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  view_mode text not null default 'simple' check (view_mode in ('simple','advanced')),
  theme text not null default 'midnight',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  base_currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.holdings (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  quantity numeric not null check (quantity >= 0),
  average_cost numeric not null check (average_cost >= 0),
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('buy','sell')),
  quantity numeric not null check (quantity > 0),
  price numeric not null check (price >= 0),
  currency text not null default 'INR',
  traded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My watchlist',
  symbols text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dashboard_layouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  layout jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_screeners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  filters jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  target_price numeric not null check (target_price >= 0),
  direction text not null check (direction in ('above','below')),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.holdings enable row level security;
alter table public.transactions enable row level security;
alter table public.watchlists enable row level security;
alter table public.dashboard_layouts enable row level security;
alter table public.saved_screeners enable row level security;
alter table public.price_alerts enable row level security;

create policy "own profile" on public.user_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own portfolios" on public.portfolios for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own holdings" on public.holdings for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own transactions" on public.transactions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own watchlists" on public.watchlists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own dashboard layouts" on public.dashboard_layouts for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own saved screeners" on public.saved_screeners for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own price alerts" on public.price_alerts for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
