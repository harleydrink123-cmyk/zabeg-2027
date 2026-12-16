create or replace function public.test_assert(condition boolean, message text)
returns void
language plpgsql
as $$
begin
  if condition is not true then
    raise exception 'FAIL: %', message;
  end if;
end;
$$;

create or replace function public.test_throws(p_sql text, p_message text)
returns void
language plpgsql
as $$
begin
  begin
    execute p_sql;
  exception when others then
    return;
  end;
  raise exception 'FAIL: expected error: %', p_message;
end;
$$;

-- ------------------------------------------------------------
-- Тестовые данные
-- ------------------------------------------------------------

insert into public.employees (id, full_name, position, about, sort_order) values
  ('00000000-0000-0000-0000-000000000001', 'Анна Морозова', 'HR-директор', '', 0),
  ('00000000-0000-0000-0000-000000000002', 'Дмитрий Соколов', 'Ведущий разработчик', '', 1),
  ('00000000-0000-0000-0000-000000000003', 'Марина Волкова', 'Аналитик', '', 2),
  ('00000000-0000-0000-0000-000000000004', 'Илья Петров', 'Менеджер', '', 3);

insert into public.admins (email) values ('admin@example.com');

-- ------------------------------------------------------------
-- Проверяем bootstrap: пустой старт
-- ------------------------------------------------------------

select public.test_assert(
  (public.get_public_bootstrap() ->> 'totalEmployees')::int = 4,
  'bootstrap totalEmployees = 4'
);
select public.test_assert(
  (public.get_public_bootstrap() ->> 'totalGoals')::int = 0,
  'bootstrap totalGoals = 0'
);
select public.test_assert(
  jsonb_array_length(public.get_public_bootstrap() -> 'runners') = 4,
  'bootstrap runners length = 4'
);
select public.test_assert(
  public.get_public_bootstrap() -> 'settings' ->> 'eventTitle' = 'Забег 2027',
  'bootstrap default eventTitle'
);
select public.test_assert(
  (public.get_public_bootstrap() ->> 'phase') = 'active',
  'bootstrap phase active'
);

-- ------------------------------------------------------------
-- Создание целей
-- ------------------------------------------------------------

select public.test_assert(
  (public.create_goal(
    '00000000-0000-0000-0000-000000000001',
    'Прочитать 12 книг',
    'Художественная и профессиональная литература',
    'learning',
    'numeric',
    12,
    3,
    'книг',
    null,
    '2027-12-31'
  ) ->> 'progress')::numeric = 0.25,
  'numeric goal progress = 0.25'
);

select public.test_assert(
  (public.create_goal(
    '00000000-0000-0000-0000-000000000001',
    'Выучить английский до C1',
    'Заниматься два раза в неделю',
    'personal',
    'checklist',
    null,
    null,
    '',
    '[{"text":"Пройти тест на уровень"},{"text":"Заниматься 3 месяца","done":true},{"text":"Сдать пробный экзамен"}]'::jsonb,
    '2027-06-30'
  ) ->> 'targetValue')::numeric = 3,
  'checklist targetValue = 3'
);

select public.test_assert(
  (public.create_goal(
    '00000000-0000-0000-0000-000000000002',
    'Запустить внутренний сервис',
    '',
    'career',
    'numeric',
    10,
    4,
    'этапов',
    null,
    null
  ) ->> 'progress')::numeric = 0.4,
  'second employee numeric goal progress = 0.4'
);

select public.test_assert(
  (public.create_goal(
    '00000000-0000-0000-0000-000000000003',
    'Пробежать полумарафон',
    '',
    'health',
    'numeric',
    21.1,
    10,
    'км',
    null,
    null
  ) ->> 'progress')::numeric = 0.4739,
  'health goal progress ~0.47'
);

-- Ошибки валидации
select public.test_throws(
  $$select public.create_goal(
    '00000000-0000-0000-0000-000000000001', 'Плохая цель', '', 'learning', 'numeric',
    10, 20, 'шт', null, null
  )$$,
  'current > target'
);

select public.test_throws(
  $$select public.create_goal(
    '00000000-0000-0000-0000-000000000001', 'X', '', 'unknown', 'numeric',
    10, 1, 'шт', null, null
  )$$,
  'invalid category'
);

update public.settings set max_goals_per_user = 2 where id = 1;
select public.test_throws(
  $$select public.create_goal(
    '00000000-0000-0000-0000-000000000001', 'Цель', '', 'hobby', 'numeric',
    10, 1, 'шт', null, null
  )$$,
  'max goals per user'
);
update public.settings set max_goals_per_user = 8 where id = 1;

-- ------------------------------------------------------------
-- Отчёты о прогрессе
-- ------------------------------------------------------------

-- Анна: 3 -> 6 книг
select public.test_assert(
  (public.report_progress(
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goals where employee_id = '00000000-0000-0000-0000-000000000001' and title = 'Прочитать 12 книг'),
    6,
    null,
    'Половина пути!',
    'fire'
  ) -> 'goal' ->> 'progress')::numeric = 0.5,
  'report_progress numeric 0.5'
);

-- Тот же прогресс без комментария — ошибка
select public.test_throws(
  format(
    $$select public.report_progress('%s', '%s', 6, null, '', 'fire')$$,
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goals where title = 'Прочитать 12 книг')
  ),
  'report without changes'
);

-- Анна завершает чек-лист
select public.test_assert(
  (public.report_progress(
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goals where title = 'Выучить английский до C1'),
    null,
    (select jsonb_agg(
       case when e ->> 'text' = 'Пройти тест на уровень' then jsonb_set(e, '{done}', 'true'::jsonb)
            when e ->> 'text' = 'Сдать пробный экзамен' then jsonb_set(e, '{done}', 'true'::jsonb)
            else e end
       order by ord
     ) from jsonb_array_elements((select steps from public.goals where title = 'Выучить английский до C1')) with ordinality as t(e, ord)),
    'Готово!',
    'star'
  ) ->> 'completedNow')::boolean = true,
  'checklist completedNow = true'
);

select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' ->> 'goalsCompleted')::int = 1,
  'myStats goalsCompleted = 1'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' ->> 'updatesCount')::int = 2,
  'myStats updatesCount = 2'
);
select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' -> 'badges' ? 'finisher',
  'badge finisher earned'
);
select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' -> 'badges' ? 'first_goal',
  'badge first_goal earned'
);

-- Обновление деталей цели
select public.test_assert(
  (public.update_goal_details(
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goals where title = 'Прочитать 12 книг'),
    'Прочитать 20 книг',
    'Обновлённое описание',
    'learning',
    20,
    'книг',
    null,
    '2027-12-31'
  ) ->> 'progress')::numeric = 0.3,
  'update_goal_details new target 20 => progress 0.3'
);

select public.test_throws(
  format(
    $$select public.update_goal_details('%s', '%s', 'Прочитать 1 книгу', '', 'learning', 1, 'книг', null, null)$$,
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goals where title = 'Прочитать 20 книг')
  ),
  'target below current'
);

-- ------------------------------------------------------------
-- Реакции поддержки
-- ------------------------------------------------------------

select public.test_assert(
  (public.toggle_reaction(
    '00000000-0000-0000-0000-000000000002',
    (select id from public.goal_updates where note = 'Готово!' limit 1),
    'fire'
  ) ->> 'active')::boolean = true,
  'reaction added'
);

select public.test_assert(
  (public.toggle_reaction(
    '00000000-0000-0000-0000-000000000003',
    (select id from public.goal_updates where note = 'Готово!' limit 1),
    'clap'
  ) -> 'update' -> 'reactions' ->> 'clap')::int = 1,
  'reaction count clap = 1'
);

select public.test_assert(
  (public.toggle_reaction(
    '00000000-0000-0000-0000-000000000002',
    (select id from public.goal_updates where note = 'Готово!' limit 1),
    'fire'
  ) ->> 'active')::boolean = false,
  'reaction toggled off'
);

select public.test_throws(
  format(
    $$select public.toggle_reaction('%s', '%s', 'heart')$$,
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goal_updates where employee_id = '00000000-0000-0000-0000-000000000001' limit 1)
  ),
  'self reaction forbidden'
);

-- ------------------------------------------------------------
-- Лента, профиль, bootstrap со статистикой
-- ------------------------------------------------------------

select public.test_assert(
  (public.get_feed('00000000-0000-0000-0000-000000000002', 20, 0, null) ->> 'total')::int >= 2,
  'feed has updates'
);
select public.test_assert(
  (public.get_feed('00000000-0000-0000-0000-000000000002', 20, 0, 'finishes') ->> 'total')::int = 1,
  'feed finishes filter total = 1'
);
select public.test_assert(
  (public.get_feed(null, 20, 0, 'personal') ->> 'total')::int = 1,
  'feed personal filter total = 1'
);
select public.test_throws(
  $$select public.get_feed(null, 20, 0, 'nonsense')$$,
  'unknown feed filter'
);

select public.test_assert(
  (public.get_profile('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002') -> 'stats' ->> 'goalsTotal')::int = 2,
  'profile stats goalsTotal = 2'
);
select public.test_assert(
  (public.get_profile('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002') -> 'stats' ->> 'reactionsReceived')::int >= 1,
  'profile reactionsReceived >= 1'
);

select public.test_assert(
  (public.get_public_bootstrap() ->> 'totalGoals')::int = 4,
  'bootstrap totalGoals = 4'
);
select public.test_assert(
  (public.get_public_bootstrap() ->> 'completedGoals')::int = 1,
  'bootstrap completedGoals = 1'
);

select public.test_assert(
  (public.update_my_profile(
    '00000000-0000-0000-0000-000000000001',
    'HR-директор',
    'Люблю книги и людей'
  ) ->> 'about') = 'Люблю книги и людей',
  'update_my_profile'
);

-- Удаление чужой цели запрещено
select public.test_throws(
  format(
    $$select public.delete_goal('%s', '%s')$$,
    '00000000-0000-0000-0000-000000000002',
    (select id from public.goals where title = 'Прочитать 20 книг')
  ),
  'delete foreign goal forbidden'
);

-- Удаление своей цели работает и уносит отчёты
select public.test_assert(
  (public.delete_goal(
    '00000000-0000-0000-0000-000000000002',
    (select id from public.goals where employee_id = '00000000-0000-0000-0000-000000000002')
  ) ->> 'deleted')::boolean = true,
  'delete own goal'
);
select public.test_assert(
  (public.get_public_bootstrap() ->> 'totalGoals')::int = 3,
  'bootstrap totalGoals after delete = 3'
);

-- ------------------------------------------------------------
-- Финальный режим запрещает изменения
-- ------------------------------------------------------------

update public.settings set finale_mode = true where id = 1;

select public.test_throws(
  $$select public.create_goal(
    '00000000-0000-0000-0000-000000000004', 'Новая цель', '', 'hobby', 'numeric',
    10, 1, 'шт', null, null
  )$$,
  'create goal blocked in finale'
);
select public.test_throws(
  format(
    $$select public.report_progress('%s', '%s', 10, null, 'ещё шаг', 'fire')$$,
    '00000000-0000-0000-0000-000000000001',
    (select id from public.goals where title = 'Прочитать 20 книг')
  ),
  'report blocked in finale'
);

select public.test_assert(
  (public.get_public_bootstrap() ->> 'phase') = 'finale',
  'bootstrap phase finale'
);

update public.settings set finale_mode = false where id = 1;

-- ------------------------------------------------------------
-- RLS и права
-- ------------------------------------------------------------

set role anon;
select public.test_throws(
  $$select count(*) from public.employees$$,
  'anon cannot read employees table directly'
);
reset role;

set role authenticated;
select set_config('request.jwt.claim.email', 'admin@example.com', false);
select public.test_assert(public.is_admin(), 'admin recognized');
select public.test_assert(
  (select count(*) from public.employees) = 4,
  'admin can read employees'
);
select public.test_assert(
  (select count(*) from public.settings) = 1,
  'admin can read settings'
);

select set_config('request.jwt.claim.email', 'not-admin@example.com', false);
select public.test_assert(not public.is_admin(), 'non-admin not recognized');
select public.test_assert(
  (select count(*) from public.employees) = 0,
  'non-admin sees no employees'
);
select public.test_assert(
  (select count(*) from public.goals) = 0,
  'non-admin sees no goals'
);

reset role;

-- Storage bucket
select public.test_assert(
  exists (select 1 from storage.buckets where id = 'avatars' and public = true),
  'avatars bucket is public'
);

-- Гранты на публичные RPC для anon
select public.test_assert(
  has_function_privilege('anon', 'public.get_public_bootstrap()', 'execute'),
  'anon can execute get_public_bootstrap'
);
select public.test_assert(
  has_function_privilege('anon', 'public.create_goal(uuid,text,text,text,text,numeric,numeric,text,jsonb,date)', 'execute'),
  'anon can execute create_goal'
);
select public.test_assert(
  has_function_privilege('anon', 'public.report_progress(uuid,uuid,numeric,jsonb,text,text)', 'execute'),
  'anon can execute report_progress'
);
select public.test_assert(
  not has_function_privilege('anon', 'public.normalize_goal_steps(jsonb)', 'execute'),
  'anon cannot execute internal helper'
);
