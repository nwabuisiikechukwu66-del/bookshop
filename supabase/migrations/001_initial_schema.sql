-- ============================================================
-- BOOKSHELF PLATFORM — INITIAL SCHEMA
-- Run this in your Supabase SQL editor
-- ============================================================

create extension if not exists "uuid-ossp";
create extension if not exists "unaccent";
create extension if not exists "pg_trgm";

-- PROFILES
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  avatar_url  text,
  role        text not null default 'patron' check (role in ('patron','keeper','admin')),
  phone       text,
  bio         text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- KEEPER PROFILES
create table public.keeper_profiles (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  shop_name   text not null,
  tagline     text,
  bio         text,
  logo_url    text,
  banner_url  text,
  location    text,
  address     text,
  website     text,
  instagram   text,
  email       text,
  phone       text,
  verified    boolean not null default false,
  rating      numeric(3,2) default 0,
  total_reviews int default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- BOOK LISTINGS
create table public.book_listings (
  id                  uuid primary key default uuid_generate_v4(),
  keeper_id           uuid not null references public.keeper_profiles(id) on delete cascade,
  title               text not null,
  author              text not null,
  isbn                text,
  cover_url           text,
  cover_color         text default '#c9b08a',
  genre               text[],
  description         text,
  language            text default 'English',
  published_year      int,
  publisher           text,
  pages               int,
  condition           text check (condition in ('new','like_new','good','fair','poor')),
  for_sale            boolean not null default false,
  for_rent            boolean not null default false,
  for_download        boolean not null default false,
  sale_price          numeric(12,2),
  rent_price_day      numeric(12,2),
  rent_deposit        numeric(12,2),
  download_price      numeric(12,2),
  download_free       boolean not null default false,
  file_url            text,
  file_size_mb        numeric(8,2),
  file_format         text check (file_format in ('pdf','epub','mobi',null)),
  stock               int not null default 0,
  search_vector       tsvector,
  active              boolean not null default true,
  featured            boolean not null default false,
  view_count          int not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index book_listings_search_idx on public.book_listings using gin(search_vector);
create index book_listings_title_trgm on public.book_listings using gin(title gin_trgm_ops);
create index book_listings_author_trgm on public.book_listings using gin(author gin_trgm_ops);

create or replace function update_book_search_vector()
returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.author, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.genre, ' '), '')), 'B');
  return new;
end;
$$ language plpgsql;

create trigger book_search_vector_trigger
  before insert or update on public.book_listings
  for each row execute function update_book_search_vector();

-- LISTING COPIES
create table public.listing_copies (
  id          uuid primary key default uuid_generate_v4(),
  listing_id  uuid not null references public.book_listings(id) on delete cascade,
  copy_ref    text,
  status      text not null default 'available' check (status in ('available','rented','sold','reserved','damaged')),
  rented_by   uuid references public.profiles(id),
  due_date    timestamptz,
  created_at  timestamptz not null default now()
);

-- ORDERS
create table public.orders (
  id              uuid primary key default uuid_generate_v4(),
  patron_id       uuid not null references public.profiles(id),
  listing_id      uuid not null references public.book_listings(id),
  keeper_id       uuid not null references public.keeper_profiles(id),
  type            text not null check (type in ('purchase','rental_deposit','download')),
  amount          numeric(12,2) not null,
  currency        text not null default 'NGN',
  status          text not null default 'pending' check (status in ('pending','paid','failed','refunded','cancelled')),
  paystack_ref    text unique,
  paystack_data   jsonb,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- RENTALS
create table public.rentals (
  id              uuid primary key default uuid_generate_v4(),
  patron_id       uuid not null references public.profiles(id),
  listing_id      uuid not null references public.book_listings(id),
  keeper_id       uuid not null references public.keeper_profiles(id),
  copy_id         uuid references public.listing_copies(id),
  order_id        uuid references public.orders(id),
  duration_days   int not null default 14,
  start_date      timestamptz,
  due_date        timestamptz,
  returned_at     timestamptz,
  status          text not null default 'pending' check (status in ('pending','active','overdue','returned','cancelled')),
  deposit_amount  numeric(12,2),
  deposit_status  text default 'held' check (deposit_status in ('held','returned','forfeited')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- DOWNLOADS
create table public.downloads (
  id              uuid primary key default uuid_generate_v4(),
  patron_id       uuid not null references public.profiles(id),
  listing_id      uuid not null references public.book_listings(id),
  order_id        uuid references public.orders(id),
  downloaded_at   timestamptz not null default now(),
  expires_at      timestamptz not null default (now() + interval '24 hours'),
  download_count  int not null default 1
);

-- MESSAGES
create table public.messages (
  id          uuid primary key default uuid_generate_v4(),
  sender_id   uuid not null references public.profiles(id),
  keeper_id   uuid not null references public.keeper_profiles(id),
  listing_id  uuid references public.book_listings(id),
  body        text not null,
  read        boolean not null default false,
  sent_at     timestamptz not null default now()
);

create index messages_keeper_idx on public.messages(keeper_id, sent_at desc);
create index messages_sender_idx on public.messages(sender_id, sent_at desc);

-- REVIEWS
create table public.reviews (
  id          uuid primary key default uuid_generate_v4(),
  patron_id   uuid not null references public.profiles(id),
  listing_id  uuid not null references public.book_listings(id),
  keeper_id   uuid not null references public.keeper_profiles(id),
  rating      int not null check (rating between 1 and 5),
  body        text,
  created_at  timestamptz not null default now(),
  unique(patron_id, listing_id)
);

-- WISHLISTS
create table public.wishlists (
  id          uuid primary key default uuid_generate_v4(),
  patron_id   uuid not null references public.profiles(id),
  listing_id  uuid not null references public.book_listings(id),
  created_at  timestamptz not null default now(),
  unique(patron_id, listing_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.keeper_profiles enable row level security;
alter table public.book_listings enable row level security;
alter table public.listing_copies enable row level security;
alter table public.orders enable row level security;
alter table public.rentals enable row level security;
alter table public.downloads enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;

create policy "profiles_public_read" on public.profiles for select using (true);
create policy "profiles_own_write" on public.profiles for all using (auth.uid() = id);

create policy "keeper_profiles_public_read" on public.keeper_profiles for select using (true);
create policy "keeper_profiles_own_write" on public.keeper_profiles for all using (auth.uid() = user_id);

create policy "listings_public_read" on public.book_listings for select using (active = true);
create policy "listings_keeper_all" on public.book_listings for all
  using (keeper_id in (select id from public.keeper_profiles where user_id = auth.uid()));

create policy "orders_patron_read" on public.orders for select using (patron_id = auth.uid());
create policy "orders_keeper_read" on public.orders for select
  using (keeper_id in (select id from public.keeper_profiles where user_id = auth.uid()));
create policy "orders_patron_insert" on public.orders for insert with check (patron_id = auth.uid());

create policy "rentals_patron_read" on public.rentals for select using (patron_id = auth.uid());
create policy "rentals_keeper_read" on public.rentals for select
  using (keeper_id in (select id from public.keeper_profiles where user_id = auth.uid()));
create policy "rentals_patron_insert" on public.rentals for insert with check (patron_id = auth.uid());
create policy "rentals_keeper_update" on public.rentals for update
  using (keeper_id in (select id from public.keeper_profiles where user_id = auth.uid()));

create policy "downloads_own" on public.downloads for all using (patron_id = auth.uid());

create policy "messages_read" on public.messages for select
  using (sender_id = auth.uid() or keeper_id in (select id from public.keeper_profiles where user_id = auth.uid()));
create policy "messages_insert" on public.messages for insert with check (sender_id = auth.uid());
create policy "messages_update" on public.messages for update
  using (keeper_id in (select id from public.keeper_profiles where user_id = auth.uid()));

create policy "reviews_public_read" on public.reviews for select using (true);
create policy "reviews_own_write" on public.reviews for all using (patron_id = auth.uid());

create policy "wishlists_own" on public.wishlists for all using (patron_id = auth.uid());

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles(id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.raw_user_meta_data->>'role', 'patron')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
