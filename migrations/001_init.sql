create table if not exists store_settings (
  id integer primary key default 1 check (id = 1),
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
  delivery_fee_cents integer not null default 0,
  min_order_cents integer not null default 0,
  is_open boolean not null default true,
  hours jsonb not null default '{}'::jsonb,
  pix_key text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id serial primary key,
  name text not null,
  sort_order integer not null default 0,
  active boolean not null default true
);

create table if not exists items (
  id serial primary key,
  category_id integer not null references categories(id),
  name text not null,
  description text not null default '',
  price_cents integer not null,
  photo_url text not null default '',
  available boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists option_groups (
  id serial primary key,
  item_id integer not null references items(id) on delete cascade,
  name text not null,
  required boolean not null default false,
  min_select integer not null default 0,
  max_select integer not null default 1,
  sort_order integer not null default 0
);

create table if not exists options (
  id serial primary key,
  group_id integer not null references option_groups(id) on delete cascade,
  name text not null,
  price_cents integer not null default 0,
  available boolean not null default true,
  sort_order integer not null default 0
);

create sequence if not exists order_number_seq start 1001;

create table if not exists orders (
  id serial primary key,
  number integer not null default nextval('order_number_seq'),
  public_token text not null unique,
  status text not null default 'recebido',
  customer_name text not null,
  customer_phone text not null,
  fulfillment text not null,
  street text not null default '',
  number_addr text not null default '',
  neighborhood text not null default '',
  complement text not null default '',
  reference text not null default '',
  payment_method text not null,
  needs_change boolean not null default false,
  change_for_cents integer,
  notes text not null default '',
  subtotal_cents integer not null,
  delivery_fee_cents integer not null,
  total_cents integer not null,
  paid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id serial primary key,
  order_id integer not null references orders(id) on delete cascade,
  item_id integer,
  name text not null,
  quantity integer not null,
  unit_price_cents integer not null,
  options_json jsonb not null default '[]'::jsonb,
  observation text not null default '',
  line_total_cents integer not null
);

create table if not exists media (
  id serial primary key,
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists push_subscriptions (
  id serial primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists app_kv (
  key text primary key,
  value text not null
);

create index if not exists orders_created_at_idx on orders (created_at desc);
create index if not exists orders_status_idx on orders (status);
create index if not exists items_category_idx on items (category_id);
