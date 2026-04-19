-- ============================================================
-- CFMS – Campus Facility Management System
-- Supabase SQL Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. Profiles (extends auth.users)
create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text not null,
  role text not null default 'user' check (role in ('user', 'admin', 'tech')),
  phone text
);

-- 2. Categories
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  base_priority int not null default 3 check (base_priority between 1 and 5)
);

-- 3. Buildings
create table if not exists buildings (
  id uuid primary key default gen_random_uuid(),
  building_name text not null
);

-- 4. Locations
create table if not exists locations (
  id uuid primary key default gen_random_uuid(),
  building_id uuid references buildings(id) on delete cascade,
  floor_number int not null,
  room_name text not null
);

-- 5. Tickets
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  category_id uuid references categories(id) on delete set null,
  location_id uuid references locations(id) on delete set null,
  room_detail text,
  description text not null,
  status text not null default 'pending'
    check (status in ('pending','assigned','in-progress','resolved','closed')),
  technician_id uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- 6. Ticket Logs
create table if not exists ticket_logs (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references tickets(id) on delete cascade,
  status_change text not null,
  changed_by uuid references profiles(id) on delete set null,
  timestamp timestamptz default now()
);

-- 7. Technician Skills
create table if not exists technician_skills (
  id uuid primary key default gen_random_uuid(),
  tech_id uuid references profiles(id) on delete cascade,
  category_id uuid references categories(id) on delete cascade,
  unique(tech_id, category_id)
);

-- 8. Feedback
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references tickets(id) on delete cascade unique,
  rating int not null check (rating between 1 and 5),
  comments text
);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

alter table profiles enable row level security;
alter table categories enable row level security;
alter table buildings enable row level security;
alter table locations enable row level security;
alter table tickets enable row level security;
alter table ticket_logs enable row level security;
alter table technician_skills enable row level security;
alter table feedback enable row level security;

-- Profiles: users can read/update their own; admins can read all
create policy "profiles_own" on profiles for all using (auth.uid() = id);
create policy "profiles_admin_read" on profiles for select using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

-- Categories, Buildings, Locations: readable by all authenticated users; writable by admin
create policy "categories_read" on categories for select using (auth.role() = 'authenticated');
create policy "categories_admin" on categories for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

create policy "buildings_read" on buildings for select using (auth.role() = 'authenticated');
create policy "buildings_admin" on buildings for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

create policy "locations_read" on locations for select using (auth.role() = 'authenticated');
create policy "locations_admin" on locations for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

-- Tickets: users see own; admins/techs see all
create policy "tickets_user_own" on tickets for select using (user_id = auth.uid());
create policy "tickets_insert_own" on tickets for insert with check (user_id = auth.uid());
create policy "tickets_admin_all" on tickets for all using (
  exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'tech'))
);

-- Ticket logs
create policy "logs_read_all" on ticket_logs for select using (auth.role() = 'authenticated');
create policy "logs_insert" on ticket_logs for insert with check (auth.role() = 'authenticated');

-- Technician skills
create policy "skills_read" on technician_skills for select using (auth.role() = 'authenticated');
create policy "skills_admin" on technician_skills for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

-- Feedback
create policy "feedback_user_own" on feedback for all using (
  exists (select 1 from tickets where tickets.id = ticket_id and tickets.user_id = auth.uid())
);
create policy "feedback_admin_read" on feedback for select using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

-- ============================================================
-- Sample seed data (optional – run after schema)
-- ============================================================

insert into categories (name, base_priority) values
  ('Plumbing', 5),
  ('Electrical', 4),
  ('HVAC / Air Conditioning', 4),
  ('Housekeeping', 2),
  ('Carpentry', 3),
  ('IT / Network', 3),
  ('Elevator', 5),
  ('General Maintenance', 2)
on conflict do nothing;

insert into buildings (building_name) values
  ('Main Academic Block'),
  ('Science & Engineering Block'),
  ('Administrative Building'),
  ('Student Hostel A'),
  ('Student Hostel B'),
  ('Library & Research Centre'),
  ('Sports Complex')
on conflict do nothing;

insert into locations (building_id, floor_number, room_name) values
  ((SELECT id FROM buildings WHERE building_name = 'Main Academic Block'), 1, 'Lecture Hall 101'),
  ((SELECT id FROM buildings WHERE building_name = 'Main Academic Block'), 2, 'Lecture Hall 201'),
  ((SELECT id FROM buildings WHERE building_name = 'Main Academic Block'), 1, 'Lab Room 102'),
  ((SELECT id FROM buildings WHERE building_name = 'Science & Engineering Block'), 1, 'Lab A'),
  ((SELECT id FROM buildings WHERE building_name = 'Science & Engineering Block'), 2, 'Lab B'),
  ((SELECT id FROM buildings WHERE building_name = 'Administrative Building'), 1, 'Office 101'),
  ((SELECT id FROM buildings WHERE building_name = 'Student Hostel A'), 1, 'Common Room'),
  ((SELECT id FROM buildings WHERE building_name = 'Student Hostel B'), 2, 'Kitchen')
on conflict do nothing;
