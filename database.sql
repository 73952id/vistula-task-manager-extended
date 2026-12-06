begin;

create table if not exists public.extended_categories (
  id integer generated always as identity primary key,
  name text not null unique check (name = btrim(name) and char_length(name) between 1 and 80)
);

create table if not exists public.extended_tasks (
  id integer generated always as identity primary key,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  completed boolean not null default false,
  category_id integer not null references public.extended_categories(id) on delete restrict
);

create index if not exists extended_tasks_category_idx on public.extended_tasks(category_id);

insert into public.extended_categories (name) values ('University'), ('Work'), ('Personal')
on conflict (name) do nothing;

alter table public.extended_categories enable row level security;
alter table public.extended_tasks enable row level security;

revoke all on public.extended_categories, public.extended_tasks from public, anon, authenticated;
grant select, insert on public.extended_categories to anon;
grant select, insert, update, delete on public.extended_tasks to anon;

drop policy if exists demo_read_categories on public.extended_categories;
create policy demo_read_categories on public.extended_categories for select to anon using (true);
drop policy if exists demo_add_categories on public.extended_categories;
create policy demo_add_categories on public.extended_categories for insert to anon with check (true);

drop policy if exists demo_read_tasks on public.extended_tasks;
create policy demo_read_tasks on public.extended_tasks for select to anon using (true);
drop policy if exists demo_add_tasks on public.extended_tasks;
create policy demo_add_tasks on public.extended_tasks for insert to anon with check (true);
drop policy if exists demo_edit_tasks on public.extended_tasks;
create policy demo_edit_tasks on public.extended_tasks for update to anon using (true) with check (true);
drop policy if exists demo_delete_tasks on public.extended_tasks;
create policy demo_delete_tasks on public.extended_tasks for delete to anon using (true);

commit;
