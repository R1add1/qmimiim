-- QmimiIm – skema kryesore. Ekzekutoje në Supabase SQL Editor ose me `supabase db push`.
-- Tabela "users" menaxhohet nga Supabase Auth (auth.users); user_profiles e zgjeron atë.

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ========== Vendndodhja ==========
create table cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  created_at timestamptz not null default now()
);

create table neighborhoods (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references cities(id) on delete cascade,
  name text not null,
  unique (city_id, name)
);

-- ========== Markete dhe degët ==========
create table supermarkets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  logo_url text,
  brand_color text not null default '#16a34a',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table supermarket_branches (
  id uuid primary key default gen_random_uuid(),
  supermarket_id uuid not null references supermarkets(id) on delete cascade,
  city_id uuid not null references cities(id),
  neighborhood_id uuid references neighborhoods(id) on delete set null,
  name text not null,
  address text not null,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  phone text,
  opening_hours text,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on supermarket_branches (city_id, active);
create index on supermarket_branches (supermarket_id);

-- ========== Produktet ==========
create table product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  icon text
);

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null default '',
  image_url text,
  barcode text unique,
  category_id uuid not null references product_categories(id),
  description text not null default '',
  size_value numeric(10,3),
  unit text not null default 'copë',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on products (category_id);
create index products_name_trgm on products using gin (name gin_trgm_ops);
create index products_brand_trgm on products using gin (brand gin_trgm_ops);

-- ========== Çmimet (për degë, jo vetëm për zinxhir) ==========
create table product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  branch_id uuid not null references supermarket_branches(id) on delete cascade,
  price numeric(10,2) not null check (price > 0),
  previous_price numeric(10,2) check (previous_price is null or previous_price > 0),
  currency char(3) not null default 'EUR',
  updated_at timestamptz not null default now(),
  source text not null default 'admin',            -- admin | csv | api | feed | demo
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','verified','demo')),
  unique (product_id, branch_id)
);
create index on product_prices (branch_id);
create index on product_prices (product_id);

create table price_history (
  id bigint generated always as identity primary key,
  product_id uuid not null references products(id) on delete cascade,
  branch_id uuid not null references supermarket_branches(id) on delete cascade,
  price numeric(10,2) not null check (price > 0),
  recorded_at timestamptz not null default now()
);
create index on price_history (product_id, recorded_at);

create table promotions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  branch_id uuid not null references supermarket_branches(id) on delete cascade,
  original_price numeric(10,2) not null check (original_price > 0),
  promo_price numeric(10,2) not null check (promo_price > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (promo_price < original_price),
  check (ends_at > starts_at)
);
create index on promotions (branch_id, active, ends_at);
create index on promotions (product_id);

-- ========== Përdoruesit ==========
create table user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  city_id uuid references cities(id),
  notify_email boolean not null default true,
  notify_push boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','editor')),
  created_at timestamptz not null default now()
);

create table shopping_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Lista ime',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on shopping_lists (user_id);

create table shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references shopping_lists(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity integer not null default 1 check (quantity between 1 and 99),
  unique (list_id, product_id)
);

create table favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  supermarket_id uuid references supermarkets(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((product_id is null) <> (supermarket_id is null))
);
create unique index favorites_user_product on favorites (user_id, product_id) where product_id is not null;
create unique index favorites_user_market on favorites (user_id, supermarket_id) where supermarket_id is not null;

create table price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  city_id uuid not null references cities(id),
  target_price numeric(10,2) check (target_price is null or target_price > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, product_id, city_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  product_id uuid references products(id) on delete set null,
  read boolean not null default false,
  channel text not null default 'in_app' check (channel in ('in_app','email','push')),
  sent_at timestamptz,                    -- plotësohet nga worker-i i email/push në të ardhmen
  created_at timestamptz not null default now()
);
create index on notifications (user_id, read, created_at desc);

-- ========== Funksione dhe triggera ==========
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_roles where user_id = auth.uid());
$$;

-- Profil automatik kur regjistrohet përdoruesi.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into user_profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Çmimi i parë i regjistruar ruhet në histori.
create or replace function on_price_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into price_history (product_id, branch_id, price, recorded_at)
    values (new.product_id, new.branch_id, new.price, new.updated_at);
  return new;
end $$;
create trigger product_prices_change_ins after insert on product_prices
  for each row execute function on_price_insert();
-- Ndryshimi i çmimit: ruan çmimin e mëparshëm, historinë dhe njofton alarmet aktive kur çmimi bie.
create or replace function on_price_change_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare branch_city uuid; pname text;
begin
  if new.price is distinct from old.price then
    new.previous_price := old.price;
    new.updated_at := now();
    insert into price_history (product_id, branch_id, price, recorded_at)
      values (new.product_id, new.branch_id, new.price, new.updated_at);
    if new.price < old.price then
      select city_id into branch_city from supermarket_branches where id = new.branch_id;
      select name into pname from products where id = new.product_id;
      insert into notifications (user_id, title, body, product_id)
        select a.user_id, 'Çmimi ra: ' || pname,
               pname || ' tani kushton €' || new.price || ' (më parë €' || old.price || ').',
               new.product_id
        from price_alerts a
        where a.active and a.product_id = new.product_id and a.city_id = branch_city
          and (a.target_price is null or new.price <= a.target_price);
    end if;
  end if;
  return new;
end $$;
create trigger product_prices_change_upd before update on product_prices
  for each row execute function on_price_change_before();
