-- ============================================================
-- «Забег 2027» — год личных рекордов
-- Схема Supabase: таблицы, RLS, RPC-функции, Storage.
--
-- Как применять:
-- 1. Создайте бесплатный проект на supabase.com.
-- 2. Откройте SQL Editor и выполните этот файл целиком.
-- 3. Создайте администратора:
--    Authentication -> Users -> Add user (email + пароль).
--    Затем выполните:
--    insert into public.admins (email)
--    values ('ваш-email@example.com')
--    on conflict (email) do nothing;
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Администраторы
-- ------------------------------------------------------------

create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------
-- Настройки забега
-- ------------------------------------------------------------

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  event_title text not null default 'Забег 2027',
  event_tagline text not null default 'Год личных рекордов',
  season_year int not null default 2027,
  finale_at timestamptz not null default '2027-12-25 15:00:00+00'::timestamptz,
  max_goals_per_user int not null default 8 check (max_goals_per_user > 0),
  team_goal int not null default 50 check (team_goal > 0),
  finale_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.settings (id)
values (1)
on conflict (id) do nothing;

alter table public.settings enable row level security;

-- ------------------------------------------------------------
-- Бегуны (сотрудники)
-- ------------------------------------------------------------

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  position text not null default '',
  about text not null default '',
  photo_url text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists employees_full_name_lower_idx
  on public.employees (lower(trim(full_name)));

create index if not exists employees_sort_idx
  on public.employees (sort_order, full_name);

alter table public.employees enable row level security;

-- ------------------------------------------------------------
-- Цели
-- ------------------------------------------------------------

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 160),
  description text not null default '' check (char_length(description) <= 500),
  category text not null check (
    category in ('career', 'learning', 'health', 'finance', 'hobby', 'personal')
  ),
  kind text not null check (kind in ('numeric', 'checklist')),
  target_value numeric(12, 2) not null default 1 check (target_value > 0),
  current_value numeric(12, 2) not null default 0 check (current_value >= 0),
  unit text not null default '' check (char_length(unit) <= 30),
  steps jsonb not null default '[]'::jsonb,
  due_date date,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists goals_employee_idx
  on public.goals (employee_id, created_at);

create index if not exists goals_category_idx
  on public.goals (category);

alter table public.goals enable row level security;

-- ------------------------------------------------------------
-- Отчёты о прогрессе
-- ------------------------------------------------------------

create table if not exists public.goal_updates (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  progress numeric(5, 4) not null check (progress >= 0 and progress <= 1),
  note text not null default '' check (char_length(note) <= 500),
  mood text not null default 'fire' check (
    mood in ('fire', 'rocket', 'smile', 'muscle', 'star')
  ),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists goal_updates_goal_idx
  on public.goal_updates (goal_id, created_at desc);

create index if not exists goal_updates_employee_idx
  on public.goal_updates (employee_id, created_at desc);

create index if not exists goal_updates_created_idx
  on public.goal_updates (created_at desc);

alter table public.goal_updates enable row level security;

-- ------------------------------------------------------------
-- Реакции поддержки
-- ------------------------------------------------------------

create table if not exists public.goal_reactions (
  update_id uuid not null references public.goal_updates (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  kind text not null check (kind in ('clap', 'fire', 'muscle', 'heart')),
  created_at timestamptz not null default now(),
  primary key (update_id, employee_id, kind)
);

create index if not exists goal_reactions_employee_idx
  on public.goal_reactions (employee_id);

alter table public.goal_reactions enable row level security;

-- ------------------------------------------------------------
-- RLS: управлять всем может только администратор
-- Публичное чтение и действия коллег идут через RPC (security definer).
-- ------------------------------------------------------------

drop policy if exists "Admins manage employees" on public.employees;
create policy "Admins manage employees"
  on public.employees
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage goals" on public.goals;
create policy "Admins manage goals"
  on public.goals
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage goal updates" on public.goal_updates;
create policy "Admins manage goal updates"
  on public.goal_updates
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage goal reactions" on public.goal_reactions;
create policy "Admins manage goal reactions"
  on public.goal_reactions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage settings" on public.settings;
create policy "Admins manage settings"
  on public.settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant usage on schema public to anon, authenticated;
revoke all on public.admins from anon, authenticated;
revoke all on public.employees, public.goals, public.goal_updates, public.goal_reactions
  from anon;
revoke all on public.settings from anon;
grant select, insert, update, delete
  on public.employees, public.goals, public.goal_updates, public.goal_reactions, public.settings
  to authenticated;

-- ------------------------------------------------------------
-- Вспомогательные функции
-- ------------------------------------------------------------

-- Прогресс цели от 0 до 1.
create or replace function public.goal_progress(g public.goals)
returns numeric
language sql
immutable
as $$
  select case
    when g.kind = 'numeric' then
      least(greatest(g.current_value / nullif(g.target_value, 0), 0), 1)
    when g.kind = 'checklist' then
      case
        when jsonb_typeof(g.steps) = 'array' and jsonb_array_length(g.steps) > 0 then
          least(
            greatest(
              (
                select count(*)::numeric
                from jsonb_array_elements(g.steps) as e
                where coalesce((e ->> 'done')::boolean, false)
              ) / jsonb_array_length(g.steps),
              0
            ),
            1
          )
        else 0
      end
  end;
$$;

-- Нормализация и проверка этапов чек-листа.
create or replace function public.normalize_goal_steps(p_steps jsonb)
returns jsonb
language plpgsql
volatile
as $$
declare
  v_result jsonb;
  v_count int;
begin
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' then
    raise exception 'Добавьте хотя бы один этап цели.';
  end if;

  v_count := jsonb_array_length(p_steps);
  if v_count < 1 or v_count > 20 then
    raise exception 'В чек-листе должно быть от 1 до 20 этапов.';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'id',
      coalesce(nullif(trim(coalesce(s ->> 'id', '')), ''), gen_random_uuid()::text),
      'text', left(trim(coalesce(s ->> 'text', '')), 160),
      'done',
      case
        when lower(coalesce(s ->> 'done', 'false')) in ('true', 't', '1') then true
        else false
      end
    )
    order by ord
  )
  into v_result
  from jsonb_array_elements(p_steps) with ordinality as t(s, ord);

  if exists (
    select 1
    from jsonb_array_elements(v_result) as e
    where char_length(coalesce(e ->> 'text', '')) < 1
  ) then
    raise exception 'У каждого этапа должно быть название.';
  end if;

  return v_result;
end;
$$;

create or replace function public.count_done_steps(p_steps jsonb)
returns numeric
language sql
immutable
as $$
  select case
    when p_steps is null or jsonb_typeof(p_steps) <> 'array' then 0
    else (
      select count(*)::numeric
      from jsonb_array_elements(p_steps) as e
      where coalesce((e ->> 'done')::boolean, false)
    )
  end;
$$;

create or replace function public.settings_json(v public.settings)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'eventTitle', v.event_title,
    'eventTagline', v.event_tagline,
    'seasonYear', v.season_year,
    'finaleAt', v.finale_at,
    'maxGoalsPerUser', v.max_goals_per_user,
    'teamGoal', v.team_goal,
    'finaleMode', v.finale_mode
  );
$$;

create or replace function public.employee_public_json(e public.employees)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', e.id,
    'fullName', e.full_name,
    'position', e.position,
    'about', e.about,
    'photoUrl', e.photo_url
  );
$$;

create or replace function public.goal_json(g public.goals)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', g.id,
    'employeeId', g.employee_id,
    'title', g.title,
    'description', g.description,
    'category', g.category,
    'kind', g.kind,
    'targetValue',
    case
      when g.kind = 'checklist' and jsonb_typeof(g.steps) = 'array'
        then jsonb_array_length(g.steps)::numeric
      else g.target_value
    end,
    'currentValue',
    case
      when g.kind = 'checklist' then public.count_done_steps(g.steps)
      else g.current_value
    end,
    'unit', g.unit,
    'steps', g.steps,
    'dueDate', g.due_date,
    'progress', round(public.goal_progress(g), 4),
    'isCompleted', public.goal_progress(g) >= 1,
    'createdAt', g.created_at,
    'updatedAt', g.updated_at
  );
$$;

-- Статистика и достижения бегуна.
create or replace function public.employee_stats(p_employee_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_goals_total int := 0;
  v_goals_completed int := 0;
  v_avg numeric := 0;
  v_max numeric := 0;
  v_prof numeric := 0;
  v_pers numeric := 0;
  v_updates int := 0;
  v_received int := 0;
  v_given int := 0;
  v_streak int := 0;
  v_weeks date[];
  v_current_week date;
  v_start date;
  v_expected date;
  v_week date;
  v_badges jsonb := '[]'::jsonb;
begin
  select
    count(*)::int,
    (count(*) filter (where public.goal_progress(g) >= 1))::int,
    coalesce(avg(public.goal_progress(g)), 0),
    coalesce(max(public.goal_progress(g)), 0),
    coalesce(
      avg(public.goal_progress(g)) filter (where g.category in ('career', 'learning', 'finance')),
      0
    ),
    coalesce(
      avg(public.goal_progress(g)) filter (where g.category in ('health', 'hobby', 'personal')),
      0
    )
  into v_goals_total, v_goals_completed, v_avg, v_max, v_prof, v_pers
  from public.goals g
  where g.employee_id = p_employee_id
    and not g.is_hidden;

  select count(*)::int
  into v_updates
  from public.goal_updates u
  join public.goals g on g.id = u.goal_id
  where u.employee_id = p_employee_id
    and not u.is_hidden
    and not g.is_hidden;

  select count(*)::int
  into v_received
  from public.goal_reactions r
  join public.goal_updates u on u.id = r.update_id
  join public.goals g on g.id = u.goal_id
  where u.employee_id = p_employee_id
    and not u.is_hidden
    and not g.is_hidden;

  select count(*)::int
  into v_given
  from public.goal_reactions r
  join public.goal_updates u on u.id = r.update_id
  join public.goals g on g.id = u.goal_id
  where r.employee_id = p_employee_id
    and not u.is_hidden
    and not g.is_hidden;

  select array_agg(w order by w desc)
  into v_weeks
  from (
    select distinct date_trunc('week', u.created_at)::date as w
    from public.goal_updates u
    join public.goals g on g.id = u.goal_id
    where u.employee_id = p_employee_id
      and not u.is_hidden
      and not g.is_hidden
  ) s;

  if v_weeks is not null then
    v_current_week := date_trunc('week', now())::date;
    v_start := v_weeks[1];
    if v_start >= v_current_week - 7 then
      v_expected := v_start;
      foreach v_week in array v_weeks loop
        if v_week = v_expected then
          v_streak := v_streak + 1;
          v_expected := v_expected - 7;
        elsif v_week < v_expected then
          exit;
        end if;
      end loop;
    end if;
  end if;

  if v_goals_total >= 1 then
    v_badges := v_badges || to_jsonb('first_goal'::text);
  end if;
  if v_updates >= 1 then
    v_badges := v_badges || to_jsonb('first_step'::text);
  end if;
  if v_max >= 0.5 then
    v_badges := v_badges || to_jsonb('halfway'::text);
  end if;
  if v_goals_completed >= 1 then
    v_badges := v_badges || to_jsonb('finisher'::text);
  end if;
  if v_goals_completed >= 3 then
    v_badges := v_badges || to_jsonb('triple'::text);
  end if;
  if v_streak >= 4 then
    v_badges := v_badges || to_jsonb('streak_4'::text);
  end if;
  if v_given >= 5 then
    v_badges := v_badges || to_jsonb('supporter'::text);
  end if;
  if v_received >= 10 then
    v_badges := v_badges || to_jsonb('inspiration'::text);
  end if;

  return jsonb_build_object(
    'employeeId', p_employee_id,
    'goalsTotal', v_goals_total,
    'goalsCompleted', v_goals_completed,
    'avgProgress', round(v_avg, 4),
    'progressProfessional', round(v_prof, 4),
    'progressPersonal', round(v_pers, 4),
    'updatesCount', v_updates,
    'reactionsReceived', v_received,
    'reactionsGiven', v_given,
    'streakWeeks', v_streak,
    'badges', v_badges
  );
end;
$$;

create or replace function public.runner_json(e public.employees)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', e.id,
    'fullName', e.full_name,
    'position', e.position,
    'about', e.about,
    'photoUrl', e.photo_url,
    'sortOrder', e.sort_order
  ) || public.employee_stats(e.id);
$$;

-- JSON одного отчёта о прогрессе с реакциями.
create or replace function public.update_json(
  u public.goal_updates,
  p_viewer_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_goal public.goals;
  v_employee public.employees;
  v_counts jsonb;
  v_mine jsonb := '[]'::jsonb;
begin
  select * into v_goal from public.goals g where g.id = u.goal_id;
  select * into v_employee from public.employees e where e.id = u.employee_id;

  select jsonb_build_object(
    'clap', (count(*) filter (where r.kind = 'clap'))::int,
    'fire', (count(*) filter (where r.kind = 'fire'))::int,
    'muscle', (count(*) filter (where r.kind = 'muscle'))::int,
    'heart', (count(*) filter (where r.kind = 'heart'))::int
  )
  into v_counts
  from public.goal_reactions r
  where r.update_id = u.id;

  if p_viewer_id is not null then
    select coalesce(jsonb_agg(r.kind order by r.kind), '[]'::jsonb)
    into v_mine
    from public.goal_reactions r
    where r.update_id = u.id
      and r.employee_id = p_viewer_id;
  end if;

  return jsonb_build_object(
    'id', u.id,
    'goalId', v_goal.id,
    'goalTitle', v_goal.title,
    'goalDescription', v_goal.description,
    'goalKind', v_goal.kind,
    'goalUnit', v_goal.unit,
    'category', v_goal.category,
    'employeeId', v_employee.id,
    'employeeName', v_employee.full_name,
    'employeePosition', v_employee.position,
    'employeePhotoUrl', v_employee.photo_url,
    'progress', round(u.progress, 4),
    'note', u.note,
    'mood', u.mood,
    'reactions', v_counts,
    'myReactions', v_mine,
    'createdAt', u.created_at
  );
end;
$$;

-- ------------------------------------------------------------
-- Публичные RPC
-- ------------------------------------------------------------

create or replace function public.get_public_bootstrap()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_employees jsonb;
  v_runners jsonb;
  v_recent jsonb := '[]'::jsonb;
  v_row public.goal_updates;
  v_total_goals int;
  v_completed_goals int;
  v_total_updates int;
  v_total_reactions int;
  v_phase text;
begin
  select * into v_settings from public.settings s where s.id = 1;
  if not found then
    raise exception 'Настройки не найдены. Выполните schema.sql.';
  end if;

  v_phase := case when v_settings.finale_mode then 'finale' else 'active' end;

  select coalesce(
    jsonb_agg(public.employee_public_json(e) order by e.sort_order, e.full_name),
    '[]'::jsonb
  )
  into v_employees
  from public.employees e
  where e.is_active;

  select coalesce(
    jsonb_agg(public.runner_json(e) order by e.sort_order, e.full_name),
    '[]'::jsonb
  )
  into v_runners
  from public.employees e
  where e.is_active;

  select count(*)::int
  into v_total_goals
  from public.goals g
  join public.employees e on e.id = g.employee_id
  where not g.is_hidden and e.is_active;

  select count(*)::int
  into v_completed_goals
  from public.goals g
  join public.employees e on e.id = g.employee_id
  where not g.is_hidden and e.is_active and public.goal_progress(g) >= 1;

  select count(*)::int
  into v_total_updates
  from public.goal_updates u
  join public.goals g on g.id = u.goal_id
  join public.employees e on e.id = u.employee_id
  where not u.is_hidden and not g.is_hidden and e.is_active;

  select count(*)::int
  into v_total_reactions
  from public.goal_reactions r
  join public.goal_updates u on u.id = r.update_id
  join public.goals g on g.id = u.goal_id
  join public.employees e on e.id = u.employee_id
  where not u.is_hidden and not g.is_hidden and e.is_active;

  for v_row in
    select u.*
    from public.goal_updates u
    join public.goals g on g.id = u.goal_id
    join public.employees e on e.id = u.employee_id
    where not u.is_hidden and not g.is_hidden and e.is_active
    order by u.created_at desc
    limit 6
  loop
    v_recent := v_recent || jsonb_build_array(public.update_json(v_row, null));
  end loop;

  return jsonb_build_object(
    'settings', public.settings_json(v_settings),
    'employees', v_employees,
    'runners', v_runners,
    'recentUpdates', v_recent,
    'totalGoals', v_total_goals,
    'completedGoals', v_completed_goals,
    'totalUpdates', v_total_updates,
    'totalReactions', v_total_reactions,
    'totalEmployees', jsonb_array_length(v_employees),
    'phase', v_phase,
    'serverNow', now()
  );
end;
$$;

create or replace function public.get_app_state(p_employee_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_me public.employees;
  v_settings public.settings;
  v_my_goals jsonb;
  v_runners jsonb;
  v_recent jsonb := '[]'::jsonb;
  v_row public.goal_updates;
  v_total_goals int;
  v_completed_goals int;
  v_total_updates int;
  v_total_reactions int;
  v_phase text;
begin
  select * into v_me
  from public.employees e
  where e.id = p_employee_id and e.is_active;

  if not found then
    raise exception 'Бегун не найден. Выберите себя заново.';
  end if;

  select * into v_settings from public.settings s where s.id = 1;
  if not found then
    raise exception 'Настройки не найдены. Выполните schema.sql.';
  end if;

  v_phase := case when v_settings.finale_mode then 'finale' else 'active' end;

  select coalesce(
    jsonb_agg(public.goal_json(g) order by g.created_at, g.title),
    '[]'::jsonb
  )
  into v_my_goals
  from public.goals g
  where g.employee_id = p_employee_id
    and not g.is_hidden;

  select coalesce(
    jsonb_agg(public.runner_json(e) order by e.sort_order, e.full_name),
    '[]'::jsonb
  )
  into v_runners
  from public.employees e
  where e.is_active;

  select count(*)::int
  into v_total_goals
  from public.goals g
  join public.employees e on e.id = g.employee_id
  where not g.is_hidden and e.is_active;

  select count(*)::int
  into v_completed_goals
  from public.goals g
  join public.employees e on e.id = g.employee_id
  where not g.is_hidden and e.is_active and public.goal_progress(g) >= 1;

  select count(*)::int
  into v_total_updates
  from public.goal_updates u
  join public.goals g on g.id = u.goal_id
  join public.employees e on e.id = u.employee_id
  where not u.is_hidden and not g.is_hidden and e.is_active;

  select count(*)::int
  into v_total_reactions
  from public.goal_reactions r
  join public.goal_updates u on u.id = r.update_id
  join public.goals g on g.id = u.goal_id
  join public.employees e on e.id = u.employee_id
  where not u.is_hidden and not g.is_hidden and e.is_active;

  for v_row in
    select u.*
    from public.goal_updates u
    join public.goals g on g.id = u.goal_id
    join public.employees e on e.id = u.employee_id
    where not u.is_hidden and not g.is_hidden and e.is_active
    order by u.created_at desc
    limit 12
  loop
    v_recent := v_recent || jsonb_build_array(public.update_json(v_row, p_employee_id));
  end loop;

  return jsonb_build_object(
    'me', public.employee_public_json(v_me),
    'settings', public.settings_json(v_settings),
    'phase', v_phase,
    'myGoals', v_my_goals,
    'runners', v_runners,
    'myStats', public.employee_stats(p_employee_id),
    'team', jsonb_build_object(
      'totalGoals', v_total_goals,
      'completedGoals', v_completed_goals,
      'totalUpdates', v_total_updates,
      'totalReactions', v_total_reactions,
      'totalEmployees', jsonb_array_length(v_runners),
      'teamGoal', v_settings.team_goal
    ),
    'recentUpdates', v_recent,
    'serverNow', now()
  );
end;
$$;

create or replace function public.get_feed(
  p_viewer_id uuid default null,
  p_limit int default 20,
  p_offset int default 0,
  p_filter text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit int;
  v_offset int;
  v_filter text;
  v_total int;
  v_items jsonb := '[]'::jsonb;
  v_row public.goal_updates;
  v_has_more boolean;
begin
  v_limit := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_offset := greatest(coalesce(p_offset, 0), 0);
  v_filter := nullif(trim(coalesce(p_filter, '')), '');
  if v_filter = 'all' then
    v_filter := null;
  end if;

  if v_filter is not null
     and v_filter not in (
       'finishes', 'professional', 'personal',
       'career', 'learning', 'health', 'finance', 'hobby', 'personal'
     ) then
    raise exception 'Неизвестный фильтр ленты.';
  end if;

  select count(*)::int
  into v_total
  from public.goal_updates u
  join public.goals g on g.id = u.goal_id
  join public.employees e on e.id = u.employee_id
  where not u.is_hidden
    and not g.is_hidden
    and e.is_active
    and (
      v_filter is null
      or (v_filter = 'finishes' and u.progress >= 1)
      or (v_filter = 'professional' and g.category in ('career', 'learning', 'finance'))
      or (v_filter = 'personal' and g.category in ('health', 'hobby', 'personal'))
      or (v_filter in ('career', 'learning', 'health', 'finance', 'hobby') and g.category = v_filter)
    );

  for v_row in
    select u.*
    from public.goal_updates u
    join public.goals g on g.id = u.goal_id
    join public.employees e on e.id = u.employee_id
    where not u.is_hidden
      and not g.is_hidden
      and e.is_active
      and (
        v_filter is null
        or (v_filter = 'finishes' and u.progress >= 1)
        or (v_filter = 'professional' and g.category in ('career', 'learning', 'finance'))
        or (v_filter = 'personal' and g.category in ('health', 'hobby', 'personal'))
        or (v_filter in ('career', 'learning', 'health', 'finance', 'hobby') and g.category = v_filter)
      )
    order by u.created_at desc, u.id desc
    limit v_limit
    offset v_offset
  loop
    v_items := v_items || jsonb_build_array(public.update_json(v_row, p_viewer_id));
  end loop;

  v_has_more := (v_offset + jsonb_array_length(v_items)) < v_total;

  return jsonb_build_object(
    'items', v_items,
    'total', v_total,
    'hasMore', v_has_more
  );
end;
$$;

create or replace function public.get_profile(
  p_employee_id uuid,
  p_viewer_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_employee public.employees;
  v_goals jsonb;
  v_updates jsonb := '[]'::jsonb;
  v_row public.goal_updates;
begin
  select * into v_employee
  from public.employees e
  where e.id = p_employee_id and e.is_active;

  if not found then
    raise exception 'Бегун не найден.';
  end if;

  select coalesce(
    jsonb_agg(public.goal_json(g) order by
      case when public.goal_progress(g) >= 1 then 1 else 0 end,
      public.goal_progress(g) desc,
      g.created_at
    ),
    '[]'::jsonb
  )
  into v_goals
  from public.goals g
  where g.employee_id = p_employee_id
    and not g.is_hidden;

  for v_row in
    select u.*
    from public.goal_updates u
    join public.goals g on g.id = u.goal_id
    where u.employee_id = p_employee_id
      and not u.is_hidden
      and not g.is_hidden
    order by u.created_at desc
    limit 30
  loop
    v_updates := v_updates || jsonb_build_array(public.update_json(v_row, p_viewer_id));
  end loop;

  return jsonb_build_object(
    'employee', public.employee_public_json(v_employee),
    'stats', public.employee_stats(p_employee_id),
    'goals', v_goals,
    'updates', v_updates
  );
end;
$$;

-- ------------------------------------------------------------
-- Действия коллег
-- ------------------------------------------------------------

create or replace function public.create_goal(
  p_employee_id uuid,
  p_title text,
  p_description text,
  p_category text,
  p_kind text,
  p_target_value numeric,
  p_current_value numeric,
  p_unit text,
  p_steps jsonb,
  p_due_date date
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_employee public.employees;
  v_settings public.settings;
  v_title text;
  v_description text;
  v_target numeric;
  v_current numeric;
  v_unit text;
  v_steps jsonb := '[]'::jsonb;
  v_goal public.goals;
  v_count int;
begin
  select * into v_employee
  from public.employees e
  where e.id = p_employee_id and e.is_active;
  if not found then
    raise exception 'Бегун не найден. Выберите себя заново.';
  end if;

  select * into v_settings from public.settings s where s.id = 1;
  if v_settings.finale_mode then
    raise exception 'Забег завершён: финальные итоги уже подведены.';
  end if;

  select count(*)::int into v_count
  from public.goals g
  where g.employee_id = p_employee_id and not g.is_hidden;
  if v_count >= v_settings.max_goals_per_user then
    raise exception 'Можно поставить не больше % целей.', v_settings.max_goals_per_user;
  end if;

  v_title := trim(coalesce(p_title, ''));
  if char_length(v_title) < 2 or char_length(v_title) > 160 then
    raise exception 'Название цели должно быть от 2 до 160 символов.';
  end if;

  v_description := trim(coalesce(p_description, ''));
  if char_length(v_description) > 500 then
    raise exception 'Описание цели слишком длинное (максимум 500 символов).';
  end if;

  if p_category is null
     or p_category not in ('career', 'learning', 'health', 'finance', 'hobby', 'personal') then
    raise exception 'Неизвестная категория цели.';
  end if;

  if p_kind is null or p_kind not in ('numeric', 'checklist') then
    raise exception 'Неизвестный тип цели.';
  end if;

  if p_kind = 'numeric' then
    v_target := coalesce(p_target_value, 0);
    if v_target <= 0 then
      raise exception 'Цель должна быть больше нуля.';
    end if;
    v_current := coalesce(p_current_value, 0);
    if v_current < 0 then
      raise exception 'Текущее значение не может быть отрицательным.';
    end if;
    if v_current > v_target then
      raise exception 'Текущее значение не может быть больше цели.';
    end if;
    v_unit := left(trim(coalesce(p_unit, '')), 30);
    v_steps := '[]'::jsonb;
  else
    v_steps := public.normalize_goal_steps(p_steps);
    v_target := jsonb_array_length(v_steps)::numeric;
    v_current := public.count_done_steps(v_steps);
    v_unit := '';
  end if;

  insert into public.goals (
    employee_id, title, description, category, kind,
    target_value, current_value, unit, steps, due_date
  )
  values (
    p_employee_id, v_title, v_description, p_category, p_kind,
    v_target, v_current, v_unit, v_steps, p_due_date
  )
  returning * into v_goal;

  return public.goal_json(v_goal);
end;
$$;

create or replace function public.update_goal_details(
  p_employee_id uuid,
  p_goal_id uuid,
  p_title text,
  p_description text,
  p_category text,
  p_target_value numeric,
  p_unit text,
  p_steps jsonb,
  p_due_date date
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_goal public.goals;
  v_title text;
  v_description text;
  v_target numeric;
  v_unit text;
  v_steps jsonb;
begin
  select * into v_settings from public.settings s where s.id = 1;
  if v_settings.finale_mode then
    raise exception 'Забег завершён: финальные итоги уже подведены.';
  end if;

  select * into v_goal
  from public.goals g
  where g.id = p_goal_id and g.employee_id = p_employee_id and not g.is_hidden
  for update;
  if not found then
    raise exception 'Цель не найдена.';
  end if;

  v_title := trim(coalesce(p_title, ''));
  if char_length(v_title) < 2 or char_length(v_title) > 160 then
    raise exception 'Название цели должно быть от 2 до 160 символов.';
  end if;

  v_description := trim(coalesce(p_description, ''));
  if char_length(v_description) > 500 then
    raise exception 'Описание цели слишком длинное (максимум 500 символов).';
  end if;

  if p_category is null
     or p_category not in ('career', 'learning', 'health', 'finance', 'hobby', 'personal') then
    raise exception 'Неизвестная категория цели.';
  end if;

  if v_goal.kind = 'numeric' then
    v_target := coalesce(p_target_value, v_goal.target_value);
    if v_target <= 0 then
      raise exception 'Цель должна быть больше нуля.';
    end if;
    if v_target < v_goal.current_value then
      raise exception 'Новая цель не может быть меньше уже достигнутого значения.';
    end if;
    v_unit := left(trim(coalesce(p_unit, '')), 30);
    update public.goals g
    set title = v_title,
        description = v_description,
        category = p_category,
        target_value = v_target,
        unit = v_unit,
        due_date = p_due_date,
        updated_at = now()
    where g.id = p_goal_id
    returning * into v_goal;
  else
    v_steps := public.normalize_goal_steps(p_steps);
    update public.goals g
    set title = v_title,
        description = v_description,
        category = p_category,
        steps = v_steps,
        target_value = jsonb_array_length(v_steps)::numeric,
        current_value = public.count_done_steps(v_steps),
        due_date = p_due_date,
        updated_at = now()
    where g.id = p_goal_id
    returning * into v_goal;
  end if;

  return public.goal_json(v_goal);
end;
$$;

create or replace function public.report_progress(
  p_employee_id uuid,
  p_goal_id uuid,
  p_current_value numeric default null,
  p_steps jsonb default null,
  p_note text default '',
  p_mood text default 'fire'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_goal public.goals;
  v_steps jsonb;
  v_note text;
  v_before numeric;
  v_after numeric;
  v_update public.goal_updates;
begin
  select * into v_settings from public.settings s where s.id = 1;
  if v_settings.finale_mode then
    raise exception 'Забег завершён: финальные итоги уже подведены.';
  end if;

  select * into v_goal
  from public.goals g
  where g.id = p_goal_id and g.employee_id = p_employee_id and not g.is_hidden
  for update;
  if not found then
    raise exception 'Цель не найдена.';
  end if;

  v_note := trim(coalesce(p_note, ''));
  if char_length(v_note) > 500 then
    raise exception 'Комментарий слишком длинный (максимум 500 символов).';
  end if;
  if p_mood is null or p_mood not in ('fire', 'rocket', 'smile', 'muscle', 'star') then
    raise exception 'Неизвестное настроение.';
  end if;

  v_before := public.goal_progress(v_goal);

  if v_goal.kind = 'numeric' then
    if p_current_value is null then
      raise exception 'Укажите текущее значение.';
    end if;
    if p_current_value < 0 then
      raise exception 'Текущее значение не может быть отрицательным.';
    end if;
    if p_current_value > v_goal.target_value then
      raise exception 'Значение не может быть больше цели (%).', trim(to_char(v_goal.target_value, 'FM999999990.##'));
    end if;
    update public.goals g
    set current_value = p_current_value,
        updated_at = now()
    where g.id = p_goal_id
    returning * into v_goal;
  else
    if p_steps is null then
      raise exception 'Передайте этапы цели.';
    end if;
    v_steps := public.normalize_goal_steps(p_steps);
    update public.goals g
    set steps = v_steps,
        target_value = jsonb_array_length(v_steps)::numeric,
        current_value = public.count_done_steps(v_steps),
        updated_at = now()
    where g.id = p_goal_id
    returning * into v_goal;
  end if;

  v_after := public.goal_progress(v_goal);

  if round(v_after, 4) = round(v_before, 4) and v_note = '' then
    raise exception 'Прогресс не изменился. Измените значение или добавьте комментарий.';
  end if;

  insert into public.goal_updates (goal_id, employee_id, progress, note, mood)
  values (p_goal_id, p_employee_id, round(v_after, 4), v_note, p_mood)
  returning * into v_update;

  return jsonb_build_object(
    'goal', public.goal_json(v_goal),
    'update', public.update_json(v_update, p_employee_id),
    'progressBefore', round(v_before, 4),
    'progressAfter', round(v_after, 4),
    'completedNow', v_after >= 1 and v_before < 1
  );
end;
$$;

create or replace function public.delete_goal(
  p_employee_id uuid,
  p_goal_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_goal public.goals;
begin
  select * into v_settings from public.settings s where s.id = 1;
  if v_settings.finale_mode then
    raise exception 'Забег завершён: финальные итоги уже подведены.';
  end if;

  select * into v_goal
  from public.goals g
  where g.id = p_goal_id and g.employee_id = p_employee_id and not g.is_hidden;
  if not found then
    raise exception 'Цель не найдена.';
  end if;

  delete from public.goals g where g.id = p_goal_id;
  return jsonb_build_object('deleted', true);
end;
$$;

create or replace function public.toggle_reaction(
  p_employee_id uuid,
  p_update_id uuid,
  p_kind text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_update public.goal_updates;
  v_deleted int := 0;
  v_active boolean;
begin
  perform 1
  from public.employees e
  where e.id = p_employee_id and e.is_active;
  if not found then
    raise exception 'Бегун не найден. Выберите себя заново.';
  end if;

  if p_kind is null or p_kind not in ('clap', 'fire', 'muscle', 'heart') then
    raise exception 'Неизвестная реакция.';
  end if;

  select u.* into v_update
  from public.goal_updates u
  join public.goals g on g.id = u.goal_id
  where u.id = p_update_id
    and not u.is_hidden
    and not g.is_hidden;
  if not found then
    raise exception 'Отчёт не найден.';
  end if;

  if v_update.employee_id = p_employee_id then
    raise exception 'Нельзя поддерживать самого себя — поддержите коллегу.';
  end if;

  delete from public.goal_reactions r
  where r.update_id = p_update_id
    and r.employee_id = p_employee_id
    and r.kind = p_kind;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    v_active := false;
  else
    insert into public.goal_reactions (update_id, employee_id, kind)
    values (p_update_id, p_employee_id, p_kind)
    on conflict do nothing;
    v_active := true;
  end if;

  return jsonb_build_object(
    'updateId', p_update_id,
    'kind', p_kind,
    'active', v_active,
    'update', public.update_json(v_update, p_employee_id)
  );
end;
$$;

create or replace function public.update_my_profile(
  p_employee_id uuid,
  p_position text,
  p_about text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_employee public.employees;
begin
  select * into v_employee
  from public.employees e
  where e.id = p_employee_id and e.is_active;
  if not found then
    raise exception 'Бегун не найден. Выберите себя заново.';
  end if;

  update public.employees e
  set position = left(trim(coalesce(p_position, '')), 120),
      about = left(trim(coalesce(p_about, '')), 300)
  where e.id = p_employee_id
  returning * into v_employee;

  return public.employee_public_json(v_employee);
end;
$$;

-- ------------------------------------------------------------
-- Права на RPC
-- ------------------------------------------------------------

revoke all on function public.get_public_bootstrap() from public;
revoke all on function public.get_app_state(uuid) from public;
revoke all on function public.get_feed(uuid, int, int, text) from public;
revoke all on function public.get_profile(uuid, uuid) from public;
revoke all on function public.create_goal(uuid, text, text, text, text, numeric, numeric, text, jsonb, date) from public;
revoke all on function public.update_goal_details(uuid, uuid, text, text, text, numeric, text, jsonb, date) from public;
revoke all on function public.report_progress(uuid, uuid, numeric, jsonb, text, text) from public;
revoke all on function public.delete_goal(uuid, uuid) from public;
revoke all on function public.toggle_reaction(uuid, uuid, text) from public;
revoke all on function public.update_my_profile(uuid, text, text) from public;
revoke all on function public.employee_stats(uuid) from public;
revoke all on function public.runner_json(public.employees) from public;
revoke all on function public.update_json(public.goal_updates, uuid) from public;
revoke all on function public.goal_json(public.goals) from public;
revoke all on function public.employee_public_json(public.employees) from public;
revoke all on function public.settings_json(public.settings) from public;
revoke all on function public.goal_progress(public.goals) from public;
revoke all on function public.normalize_goal_steps(jsonb) from public;
revoke all on function public.count_done_steps(jsonb) from public;

grant execute on function public.get_public_bootstrap() to anon, authenticated;
grant execute on function public.get_app_state(uuid) to anon, authenticated;
grant execute on function public.get_feed(uuid, int, int, text) to anon, authenticated;
grant execute on function public.get_profile(uuid, uuid) to anon, authenticated;
grant execute on function public.create_goal(uuid, text, text, text, text, numeric, numeric, text, jsonb, date) to anon, authenticated;
grant execute on function public.update_goal_details(uuid, uuid, text, text, text, numeric, text, jsonb, date) to anon, authenticated;
grant execute on function public.report_progress(uuid, uuid, numeric, jsonb, text, text) to anon, authenticated;
grant execute on function public.delete_goal(uuid, uuid) to anon, authenticated;
grant execute on function public.toggle_reaction(uuid, uuid, text) to anon, authenticated;
grant execute on function public.update_my_profile(uuid, text, text) to anon, authenticated;
grant execute on function public.employee_stats(uuid) to anon, authenticated;
grant execute on function public.goal_progress(public.goals) to anon, authenticated;

-- ------------------------------------------------------------
-- Storage: фото бегунов
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars"
  on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "Admins upload avatars" on storage.objects;
create policy "Admins upload avatars"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'avatars' and public.is_admin());

drop policy if exists "Admins update avatars" on storage.objects;
create policy "Admins update avatars"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'avatars' and public.is_admin())
  with check (bucket_id = 'avatars' and public.is_admin());

drop policy if exists "Admins delete avatars" on storage.objects;
create policy "Admins delete avatars"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'avatars' and public.is_admin());

-- Обновляем кэш схемы PostgREST
notify pgrst, 'reload schema';
