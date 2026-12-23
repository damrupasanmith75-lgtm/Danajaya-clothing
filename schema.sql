-- DHANAJAYA CLOTHY - Run in Supabase SQL Editor.
-- IMPORTANT: After creating your one owner user in Authentication > Users,
-- copy that user's UUID and replace OWNER_AUTH_USER_UUID below.
-- Do not leave the placeholder in place.
create table if not exists public.shop_owner_config (
 id integer primary key default 1 check(id=1),
 owner_user_id uuid not null references auth.users(id)
);
-- Replace the UUID below with your actual Supabase Auth user UUID:
-- insert into public.shop_owner_config(id, owner_user_id)
-- values (1, 'OWNER_AUTH_USER_UUID')
-- on conflict (id) do update set owner_user_id=excluded.owner_user_id;

create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null, category text not null, variant text default '',
 cost_price numeric(12,2) not null default 0 check(cost_price>=0),
 sale_price numeric(12,2) not null default 0 check(sale_price>=0),
 quantity integer not null default 0 check(quantity>=0),
 min_stock integer not null default 0 check(min_stock>=0),
 created_at timestamptz not null default now()
);
create table if not exists public.sales (
 id uuid primary key default gen_random_uuid(),
 receipt_no text not null unique, sale_date date not null default current_date,
 payment_method text not null default 'Cash' check(payment_method='Cash'),
 total numeric(12,2) not null check(total>=0), profit numeric(12,2) not null,
 created_at timestamptz not null default now()
);
create table if not exists public.sale_items (
 id uuid primary key default gen_random_uuid(),
 sale_id uuid not null references public.sales(id) on delete cascade,
 product_id uuid references public.products(id),
 product_name text not null, variant text default '',
 quantity integer not null check(quantity>0), unit_price numeric(12,2) not null,
 cost_price numeric(12,2) not null, line_total numeric(12,2) not null,
 line_profit numeric(12,2) not null
);
alter table public.shop_owner_config enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;

-- Remove earlier permissive authenticated-user policies if they exist.
drop policy if exists "authenticated owner products" on public.products;
drop policy if exists "authenticated owner sales" on public.sales;
drop policy if exists "authenticated owner sale items" on public.sale_items;

create policy "owner can read own config" on public.shop_owner_config
for select to authenticated using (owner_user_id = auth.uid());
create policy "owner products only" on public.products
for all to authenticated using (exists(select 1 from public.shop_owner_config c where c.owner_user_id=auth.uid()))
with check (exists(select 1 from public.shop_owner_config c where c.owner_user_id=auth.uid()));
create policy "owner sales only" on public.sales
for all to authenticated using (exists(select 1 from public.shop_owner_config c where c.owner_user_id=auth.uid()))
with check (exists(select 1 from public.shop_owner_config c where c.owner_user_id=auth.uid()));
create policy "owner sale items only" on public.sale_items
for all to authenticated using (exists(select 1 from public.shop_owner_config c where c.owner_user_id=auth.uid()))
with check (exists(select 1 from public.shop_owner_config c where c.owner_user_id=auth.uid()));

-- Set owner:
-- insert into public.shop_owner_config(id, owner_user_id)
-- values (1, 'YOUR-OWNER-USER-UUID')
-- on conflict (id) do update set owner_user_id=excluded.owner_user_id;

-- Create a unique owner account manually in Supabase Authentication > Users.
-- Disable public sign-ups. Never put service_role key in config.js.


-- Atomic Quick Sale: inserts sale + item + reduces stock in ONE transaction.
-- Runs as the authenticated user and remains subject to the RLS policies above.
create or replace function public.record_cash_sale(
 p_product_id uuid,
 p_quantity integer,
 p_unit_price numeric,
 p_receipt_no text,
 p_sale_date date default current_date
) returns public.sales
language plpgsql
set search_path = public
as $$
declare
 v_product public.products%rowtype;
 v_sale public.sales%rowtype;
 v_total numeric(12,2);
 v_profit numeric(12,2);
begin
 if auth.uid() is null then
   raise exception 'Authentication required';
 end if;
 select * into v_product from public.products
 where id = p_product_id for update;
 if not found then raise exception 'Product not found'; end if;
 if p_quantity is null or p_quantity < 1 then raise exception 'Invalid quantity'; end if;
 if v_product.quantity < p_quantity then raise exception 'Insufficient stock'; end if;
 if p_unit_price is null or p_unit_price < 0 then raise exception 'Invalid sale price'; end if;
 v_total := p_quantity * p_unit_price;
 v_profit := p_quantity * (p_unit_price - v_product.cost_price);
 insert into public.sales(receipt_no,sale_date,payment_method,total,profit)
 values(p_receipt_no,coalesce(p_sale_date,current_date),'Cash',v_total,v_profit)
 returning * into v_sale;
 insert into public.sale_items(sale_id,product_id,product_name,variant,quantity,unit_price,cost_price,line_total,line_profit)
 values(v_sale.id,v_product.id,v_product.name,v_product.variant,p_quantity,p_unit_price,v_product.cost_price,v_total,v_profit);
 update public.products set quantity = quantity - p_quantity where id = v_product.id;
 return v_sale;
end;
$$;
grant execute on function public.record_cash_sale(uuid,integer,numeric,text,date) to authenticated;
