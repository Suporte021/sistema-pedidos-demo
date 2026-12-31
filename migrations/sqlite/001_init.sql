create table if not exists store_settings (
  id integer primary key check (id = 1),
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
  is_open integer not null default 1,
  hours text not null default '{}',
  pix_key text not null default '',
  updated_at text not null default (datetime('now'))
);

create table if not exists categories (
  id integer primary key autoincrement,
  name text not null,
  sort_order integer not null default 0,
  active integer not null default 1
);

create table if not exists items (
  id integer primary key autoincrement,
  category_id integer not null references categories(id),
  name text not null,
  description text not null default '',
  price_cents integer not null,
  photo_url text not null default '',
  available integer not null default 1,
  sort_order integer not null default 0
);

create table if not exists option_groups (
  id integer primary key autoincrement,
  item_id integer not null references items(id) on delete cascade,
  name text not null,
  required integer not null default 0,
  min_select integer not null default 0,
  max_select integer not null default 1,
  sort_order integer not null default 0
);

create table if not exists options (
  id integer primary key autoincrement,
  group_id integer not null references option_groups(id) on delete cascade,
  name text not null,
  price_cents integer not null default 0,
  available integer not null default 1,
  sort_order integer not null default 0
);

create table if not exists orders (
  id integer primary key autoincrement,
  number integer not null,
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
  needs_change integer not null default 0,
  change_for_cents integer,
  notes text not null default '',
  subtotal_cents integer not null,
  delivery_fee_cents integer not null,
  total_cents integer not null,
  paid integer not null default 0,
  created_at text not null default (datetime('now')),
  updated_at text not null default (datetime('now'))
);

create table if not exists order_items (
  id integer primary key autoincrement,
  order_id integer not null references orders(id) on delete cascade,
  item_id integer,
  name text not null,
  quantity integer not null,
  unit_price_cents integer not null,
  options_json text not null default '[]',
  observation text not null default '',
  line_total_cents integer not null
);

create table if not exists media (
  id integer primary key autoincrement,
  mime text not null,
  bytes blob not null,
  created_at text not null default (datetime('now'))
);

create table if not exists push_subscriptions (
  id integer primary key autoincrement,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at text not null default (datetime('now'))
);

create table if not exists app_kv (
  key text primary key,
  value text not null
);

create index if not exists orders_created_at_idx on orders (created_at desc);
create index if not exists orders_status_idx on orders (status);
create index if not exists items_category_idx on items (category_id);
