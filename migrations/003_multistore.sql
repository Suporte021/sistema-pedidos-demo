-- Multi-loja: cada negócio vira uma loja com URL, tipo e painel próprios.

create table if not exists stores (
  id serial primary key,
  slug text not null unique,
  kind text not null default 'delivery',
  name text not null,
  tagline text not null default '',
  logo_url text not null default '',
  cover_url text not null default '',
  primary_color text not null default '#9a3412',
  accent_color text not null default '#3f6212',
  whatsapp text not null default '',
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  instagram text not null default '',
  delivery_fee_cents integer not null default 0,
  min_order_cents integer not null default 0,
  is_open boolean not null default true,
  hours jsonb not null default '{}'::jsonb,
  hours_note text not null default '',
  pix_key text not null default '',
  admin_user text not null default 'dono',
  admin_password_hash text not null default '',
  active boolean not null default true,
  slot_minutes integer not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into stores (
  slug, kind, name, tagline, logo_url, cover_url, primary_color, accent_color,
  whatsapp, phone, address, city, delivery_fee_cents, min_order_cents, is_open, hours, pix_key,
  admin_user
)
select
  'sabor-da-chapada',
  'delivery',
  name, tagline, logo_url, cover_url, primary_color, accent_color,
  whatsapp, phone, address, city, delivery_fee_cents, min_order_cents, is_open, hours, pix_key,
  'dono'
from store_settings
where id = 1
  and not exists (select 1 from stores where slug = 'sabor-da-chapada');

alter table categories add column if not exists store_id integer references stores(id);
alter table items add column if not exists store_id integer references stores(id);
alter table orders add column if not exists store_id integer references stores(id);
alter table media add column if not exists store_id integer references stores(id);
alter table push_subscriptions add column if not exists store_id integer references stores(id);

update categories set store_id = (select id from stores where slug = 'sabor-da-chapada') where store_id is null;
update items set store_id = (select id from stores where slug = 'sabor-da-chapada') where store_id is null;
update orders set store_id = (select id from stores where slug = 'sabor-da-chapada') where store_id is null;
update push_subscriptions set store_id = (select id from stores where slug = 'sabor-da-chapada') where store_id is null;

create table if not exists rooms (
  id serial primary key,
  store_id integer not null references stores(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_cents integer not null default 0,
  capacity integer not null default 2,
  quantity integer not null default 1,
  photo_url text not null default '',
  available boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists reservations (
  id serial primary key,
  store_id integer not null references stores(id) on delete cascade,
  public_token text not null unique,
  status text not null default 'pendente',
  customer_name text not null,
  customer_phone text not null,
  room_id integer references rooms(id),
  room_name text not null,
  check_in text not null,
  check_out text not null,
  guests integer not null default 1,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists services (
  id serial primary key,
  store_id integer not null references stores(id) on delete cascade,
  name text not null,
  description text not null default '',
  duration_minutes integer not null default 30,
  price_cents integer not null default 0,
  photo_url text not null default '',
  available boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists professionals (
  id serial primary key,
  store_id integer not null references stores(id) on delete cascade,
  name text not null,
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists appointments (
  id serial primary key,
  store_id integer not null references stores(id) on delete cascade,
  public_token text not null unique,
  status text not null default 'pendente',
  customer_name text not null,
  customer_phone text not null,
  service_id integer references services(id),
  service_name text not null,
  professional_id integer references professionals(id),
  professional_name text not null default '',
  starts_at text not null,
  duration_minutes integer not null default 30,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists login_attempts (
  id serial primary key,
  bucket text not null,
  attempted_at timestamptz not null default now()
);

create index if not exists stores_slug_idx on stores (slug);
create index if not exists categories_store_idx on categories (store_id);
create index if not exists items_store_idx on items (store_id);
create index if not exists orders_store_idx on orders (store_id, created_at desc);
create index if not exists reservations_store_idx on reservations (store_id, created_at desc);
create index if not exists appointments_store_idx on appointments (store_id, starts_at);
create index if not exists login_attempts_bucket_idx on login_attempts (bucket, attempted_at desc);
create index if not exists rooms_store_idx on rooms (store_id);
create index if not exists services_store_idx on services (store_id);
