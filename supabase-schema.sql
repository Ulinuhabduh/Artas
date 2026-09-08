-- =======================================================
-- Skema Database Artas (FUNd) untuk Supabase (PostgreSQL)
-- Jalankan skrip ini di: Supabase Dashboard -> SQL Editor
-- =======================================================

-- 1. Tabel Akun & Dompet
create table if not exists public.accounts (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  name text not null,
  type text not null check (type in ('cash', 'bank', 'ewallet', 'lainnya', 'other')),
  saldo_awal bigint not null default 0,
  created_at timestamptz default now()
);

-- 2. Tabel Kategori
create table if not exists public.categories (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  name text not null,
  type text not null check (type in ('income', 'expense')),
  icon text not null default 'keluar',
  color text not null default '#10b981',
  created_at timestamptz default now()
);

-- 3. Tabel Transaksi
create table if not exists public.transactions (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  tanggal date not null,
  type text not null check (type in ('income', 'expense', 'transfer')),
  jumlah bigint not null,
  kategori_id text not null,
  akun_id text not null,
  catatan text not null default '',
  transfer_ke_akun_id text,
  created_at timestamptz default now()
);

-- 4. Tabel Anggaran (Budget)
create table if not exists public.budgets (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  kategori_id text not null,
  bulan text not null, -- Format YYYY-MM
  batas bigint not null,
  created_at timestamptz default now()
);

-- 5. Tabel Target Tabungan
create table if not exists public.goals (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  nama text not null,
  target bigint not null,
  terkumpul bigint not null default 0,
  tenggat date,
  catatan text,
  created_at timestamptz default now()
);

-- =======================================================
-- ROW LEVEL SECURITY (RLS) - Menjamin Data Pengguna Privat
-- =======================================================
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.goals enable row level security;

-- Policies untuk Accounts
create policy "Akses akun sendiri" on public.accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies untuk Categories
create policy "Akses kategori sendiri" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies untuk Transactions
create policy "Akses transaksi sendiri" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies untuk Budgets
create policy "Akses anggaran sendiri" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Policies untuk Goals
create policy "Akses target sendiri" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =======================================================
-- Index untuk Optimasi Performa Query
-- =======================================================
create index if not exists idx_transactions_user_date on public.transactions (user_id, tanggal desc);
create index if not exists idx_budgets_user_month on public.budgets (user_id, bulan);
create index if not exists idx_categories_user on public.categories (user_id);
create index if not exists idx_accounts_user on public.accounts (user_id);

-- 6. Tabel Transaksi Berulang & Langganan Rutin
create table if not exists public.recurring_transactions (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  nama text not null,
  type text not null check (type in ('income', 'expense')),
  jumlah bigint not null,
  kategori_id text not null,
  akun_id text not null,
  frekuensi text not null check (frekuensi in ('harian', 'mingguan', 'bulanan', 'tahunan')),
  tanggal_jatuh_tempo integer not null,
  terakhir_dicatat date,
  aktif boolean not null default true,
  catatan text,
  created_at timestamptz default now()
);

-- 7. Tabel Utang & Piutang
create table if not exists public.debts (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null default auth.uid(),
  tipe text not null check (tipe in ('utang', 'piutang')),
  pihak text not null,
  total_nominal bigint not null,
  terbayar bigint not null default 0,
  tanggal_mulai date not null,
  tenggat date,
  status text not null check (status in ('belum_lunas', 'lunas')),
  catatan text,
  akun_id text,
  riwayat jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

-- RLS untuk tabel baru
alter table public.recurring_transactions enable row level security;
alter table public.debts enable row level security;

create policy "Akses transaksi berulang sendiri" on public.recurring_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Akses utang piutang sendiri" on public.debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists idx_recurring_user on public.recurring_transactions (user_id);
create index if not exists idx_debts_user on public.debts (user_id);

-- =======================================================
-- REALTIME SUBSCRIPTION
-- Mengaktifkan sinkronisasi otomatis langsung (live) antar perangkat
-- =======================================================
alter table public.accounts replica identity full;
alter table public.categories replica identity full;
alter table public.transactions replica identity full;
alter table public.budgets replica identity full;
alter table public.goals replica identity full;
alter table public.recurring_transactions replica identity full;
alter table public.debts replica identity full;

-- Tambahkan tabel ke publikasi realtime Supabase
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'accounts'
  ) then
    alter publication supabase_realtime add table public.accounts;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'budgets'
  ) then
    alter publication supabase_realtime add table public.budgets;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'goals'
  ) then
    alter publication supabase_realtime add table public.goals;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'recurring_transactions'
  ) then
    alter publication supabase_realtime add table public.recurring_transactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'debts'
  ) then
    alter publication supabase_realtime add table public.debts;
  end if;
end $$;
