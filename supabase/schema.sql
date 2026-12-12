create extension if not exists btree_gist;
create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, phone text, is_admin boolean not null default false);
create table plans(id text primary key, name text not null, price_cents int not null, monthly_booking_limit int);
insert into plans values('basic','Basic',0,30),('business','Business',19900,null),('premium','Premium',39900,null);
create table cuisines(name text primary key);
insert into cuisines values('African'),('Grill'),('Italian'),('Indian'),('Seafood'),('Café');
create table restaurants(id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references profiles,
 name text not null, description text, address text, suburb text, city text, lat double precision, lng double precision, phone text,
 cuisine text references cuisines, price_band int check(price_band between 1 and 4),
 seating_minutes int not null default 120, plan_id text not null default 'basic' references plans,
 status text not null default 'pending' check(status in('pending','approved','rejected','suspended')), featured boolean not null default false);
create table photos(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants on delete cascade, path text not null);
create table opening_hours(restaurant_id uuid references restaurants on delete cascade, weekday int check(weekday between 0 and 6), opens time not null, closes time not null, primary key(restaurant_id,weekday,opens));
create table menus(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants on delete cascade, name text not null, unique(id,restaurant_id));
create table menu_items(id uuid primary key default gen_random_uuid(), menu_id uuid not null, restaurant_id uuid not null, name text not null, price_cents int check(price_cents>=0),
 foreign key(menu_id,restaurant_id) references menus(id,restaurant_id) on delete cascade);
create table dining_tables(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants on delete cascade, label text not null, seats int not null check(seats>0), unique(id,restaurant_id));
create table reservations(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants, table_id uuid not null,
 customer_id uuid not null references profiles, guests int not null check(guests>0), during tstzrange not null, contact_phone text not null,
 status text not null default 'pending' check(status in('pending','confirmed','rejected','cancelled','completed')),
 foreign key(table_id,restaurant_id) references dining_tables(id,restaurant_id),
 exclude using gist(table_id with =, during with &&) where(status in('pending','confirmed')));
create table reviews(reservation_id uuid primary key references reservations, restaurant_id uuid not null references restaurants, customer_id uuid not null references profiles, rating int not null check(rating between 1 and 5), body text);
create table favourites(customer_id uuid references profiles on delete cascade, restaurant_id uuid references restaurants on delete cascade, primary key(customer_id,restaurant_id));
create table promotions(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants on delete cascade, title text not null, ends_on date);
create table payments(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null references restaurants, plan_id text not null references plans, amount_cents int not null, provider_ref text unique, paid_at timestamptz);

create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and is_admin) $$;
create function manages(r uuid) returns boolean language sql stable security definer set search_path=public as
$$ select is_admin() or exists(select 1 from restaurants where id=r and owner_id=auth.uid()) $$;
create function is_live(r uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from restaurants where id=r and status='approved') $$;
create function set_restaurant_status(r uuid, s text) returns void language plpgsql security definer set search_path=public as
$$ begin if not is_admin() then raise exception 'Admins only'; end if; update restaurants set status=s where id=r; end $$;
create function new_profile() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into profiles(id,full_name) values(new.id,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_profile();

do $$ declare t text; begin
 foreach t in array array['profiles','plans','cuisines','restaurants','photos','opening_hours','menus','menu_items','dining_tables','reservations','reviews','favourites','promotions','payments'] loop
  execute format('alter table %I enable row level security',t); end loop;
 foreach t in array array['photos','opening_hours','menus','menu_items','promotions'] loop
  execute format('create policy see on %I for select using(is_live(restaurant_id) or manages(restaurant_id))',t);
  execute format('create policy edit on %I for all using(manages(restaurant_id)) with check(manages(restaurant_id))',t); end loop;
end $$;
create policy own_read on profiles for select using(id=auth.uid() or is_admin());
create policy own_edit on profiles for update using(id=auth.uid());
revoke update on profiles from anon, authenticated; grant update(full_name,phone) on profiles to authenticated;
create policy see on plans for select using(true);
create policy edit on plans for all using(is_admin()) with check(is_admin());
create policy see on cuisines for select using(true);
create policy edit on cuisines for all using(is_admin()) with check(is_admin());
create policy see on restaurants for select using(status='approved' or owner_id=auth.uid() or is_admin());
create policy add on restaurants for insert with check(owner_id=auth.uid() and status='pending' and plan_id='basic' and not featured);
create policy edit on restaurants for update using(manages(id));
revoke update on restaurants from anon, authenticated;
grant update(name,description,address,suburb,city,lat,lng,phone,cuisine,price_band,seating_minutes) on restaurants to authenticated;
create policy own on dining_tables for all using(manages(restaurant_id)) with check(manages(restaurant_id));
create policy see on reservations for select using(customer_id=auth.uid() or manages(restaurant_id));
-- No direct booking writes: Phase 3 adds checked database functions.
create policy see on reviews for select using(true);
create policy add on reviews for insert with check(customer_id=auth.uid() and exists(select 1 from reservations x where x.id=reviews.reservation_id and x.restaurant_id=reviews.restaurant_id and x.customer_id=auth.uid() and x.status='completed'));
create policy own on favourites for all using(customer_id=auth.uid()) with check(customer_id=auth.uid());
create policy see on payments for select using(manages(restaurant_id));

-- Data API access. New Supabase projects need explicit grants; RLS still limits rows.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select on plans,cuisines,restaurants,photos,opening_hours,menus,menu_items,promotions,reviews to anon;
grant select on all tables in schema public to authenticated;
grant insert,update,delete on plans,cuisines,photos,opening_hours,menus,menu_items,promotions,dining_tables,favourites to authenticated;
grant insert on restaurants,reviews to authenticated;
