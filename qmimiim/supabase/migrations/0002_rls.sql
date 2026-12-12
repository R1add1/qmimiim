-- Row Level Security. Përdoruesit normalë NUK mund të ndryshojnë çmime ose të dhëna admini.

alter table cities enable row level security;
alter table neighborhoods enable row level security;
alter table supermarkets enable row level security;
alter table supermarket_branches enable row level security;
alter table product_categories enable row level security;
alter table products enable row level security;
alter table product_prices enable row level security;
alter table price_history enable row level security;
alter table promotions enable row level security;
alter table user_profiles enable row level security;
alter table admin_roles enable row level security;
alter table shopping_lists enable row level security;
alter table shopping_list_items enable row level security;
alter table favorites enable row level security;
alter table price_alerts enable row level security;
alter table notifications enable row level security;

-- ---- Katalogu publik: të gjithë lexojnë, vetëm admini shkruan ----
do $$
declare t text;
begin
  foreach t in array array[
    'cities','neighborhoods','supermarkets','supermarket_branches','product_categories',
    'products','product_prices','price_history','promotions'
  ] loop
    execute format('create policy "%1$s_read" on %1$I for select using (true)', t);
    execute format('create policy "%1$s_admin_insert" on %1$I for insert with check (is_admin())', t);
    execute format('create policy "%1$s_admin_update" on %1$I for update using (is_admin()) with check (is_admin())', t);
    execute format('create policy "%1$s_admin_delete" on %1$I for delete using (is_admin())', t);
  end loop;
end $$;

-- Llogaria e çaktivizuar nga admini humb qasjen në të dhënat personale.
create or replace function is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_active from user_profiles where id = auth.uid()), false);
$$;

-- ---- Profili ----
create policy profiles_select on user_profiles for select
  using (id = auth.uid() or is_admin());
create policy profiles_update_own on user_profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and is_active = (select p.is_active from user_profiles p where p.id = auth.uid()));
create policy profiles_admin_update on user_profiles for update
  using (is_admin()) with check (is_admin());

-- ---- Rolet ----
create policy roles_select on admin_roles for select using (user_id = auth.uid() or is_admin());
create policy roles_admin_write on admin_roles for all using (is_admin()) with check (is_admin());

-- ---- Listat e blerjes ----
create policy lists_own on shopping_lists for all
  using (user_id = auth.uid() and is_active_user()) with check (user_id = auth.uid() and is_active_user());
create policy lists_admin_read on shopping_lists for select using (is_admin());
create policy list_items_own on shopping_list_items for all
  using (exists (select 1 from shopping_lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from shopping_lists l where l.id = list_id and l.user_id = auth.uid()));

-- ---- Të preferuarat dhe alarmet ----
create policy favorites_own on favorites for all
  using (user_id = auth.uid() and is_active_user()) with check (user_id = auth.uid() and is_active_user());
create policy favorites_admin_read on favorites for select using (is_admin());
create policy alerts_own on price_alerts for all
  using (user_id = auth.uid() and is_active_user()) with check (user_id = auth.uid() and is_active_user());
create policy alerts_admin_read on price_alerts for select using (is_admin());

-- ---- Njoftimet: përdoruesi lexon/shënon/fshin; krijohen vetëm nga trigger-i (security definer) ----
create policy notifications_select on notifications for select using (user_id = auth.uid());
create policy notifications_update on notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on notifications for delete using (user_id = auth.uid());

-- ---- Storage (logot dhe fotot e produkteve) ----
-- Krijo bucket-et "logos" dhe "product-images" si publike në Supabase Storage, pastaj:
-- create policy "public read" on storage.objects for select using (bucket_id in ('logos','product-images'));
-- create policy "admin write" on storage.objects for all
--   using (bucket_id in ('logos','product-images') and is_admin())
--   with check (bucket_id in ('logos','product-images') and is_admin());

-- Për të bërë veten admin pas regjistrimit (ekzekuto një herë si pronar i projektit):
-- insert into admin_roles (user_id, role) select id, 'admin' from auth.users where email = 'ti@shembull.com';
