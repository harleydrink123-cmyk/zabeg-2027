# Забег 2027

**Год личных рекордов** — сайт-трекер целей для команды: коллеги ставят профессиональные и личные цели на 2027 год, отмечают прогресс, поддерживают друг друга реакциями, а на анимированной беговой дорожке видно, кто как движется к финишу.

- **Стек:** React 19 + TypeScript + Vite, статика на GitHub Pages.
- **Данные:** Supabase (Postgres + RLS + RPC + Auth для администратора + Storage для фото).
- **Прокси:** Netlify Function `/sb/*` → Supabase (на случай блокировки `*.supabase.co` у мобильных операторов).
- **Демо-режим:** `?demo=1` — вымышленные бегуны, данные только в браузере.

Подробная концепция — в [`CONCEPT.md`](CONCEPT.md).

---

## Быстрый старт

Требуется Node.js >= 22.12.

```powershell
npm install
npm run dev
```

Без переменных окружения сайт запустится в **демо-режиме**:
- вымышленные 12 бегунов, 31 цель, 85 отчётов;
- вход в админку: любой email с `@`, пароль `admin`;
- данные хранятся в `localStorage` браузера;
- сбросить демо можно в админке → Настройки.

Проверка сборки и SQL:

```powershell
npm run typecheck
npm run build
npm run test:sql
```

---

## Демо-ссылки

После деплоя доступны:

- боевой сайт: `https://harleydrink123-cmyk.github.io/zabeg-2027/`
- демо: `https://harleydrink123-cmyk.github.io/zabeg-2027/?demo=1#/`
- демо-админка: `https://harleydrink123-cmyk.github.io/zabeg-2027/?demo=1#/admin` (пароль `admin`)
- боевая админка: `https://harleydrink123-cmyk.github.io/zabeg-2027/#/admin`
- прокси Supabase: `https://zabeg-2027-proxy.netlify.app/sb`

---

## Подключение Supabase

### 1. Создайте проект

1. [supabase.com](https://supabase.com) → **New project**.
2. Название: `zabeg-2027`, план Free, регион ближе к команде (обычно Frankfurt `eu-central-1`).
3. Нажмите **Generate a password** и сохраните пароль базы данных.

### 2. Выполните схему

1. Supabase → **SQL Editor** → новый запрос.
2. Скопируйте содержимое [`supabase/schema.sql`](supabase/schema.sql) и выполните целиком.
3. Появятся таблицы `admins`, `settings`, `employees`, `goals`, `goal_updates`, `goal_reactions` и bucket `avatars` в Storage.

Схема идемпотентна: её можно выполнять повторно.

### 3. Создайте администратора

1. **Authentication → Users → Add user** — email и пароль, включите **Auto Confirm User**.
2. В **SQL Editor** выполните (подставьте email администратора):

```sql
insert into public.admins (email)
values ('admin@example.com')
on conflict (email) do nothing;
```

Пароль администратора хранится только в Supabase Auth. В коде и репозитории его нет.

### 4. Подключите сайт к Supabase

В **Project Settings → API** скопируйте Project URL и **publishable / anon public key**.

Создайте `.env.local` в корне:

```env
VITE_SUPABASE_URL=https://ваш-проект.supabase.co
VITE_SUPABASE_ANON_KEY=ваш-anon-key
```

Если используете прокси (рекомендуется для российских мобильных операторов):

```env
VITE_SUPABASE_URL=https://ваш-проект.netlify.app/sb
VITE_SUPABASE_ANON_KEY=ваш-anon-key
VITE_SUPABASE_CANONICAL_URL=https://ваш-проект.supabase.co
```

`VITE_SUPABASE_CANONICAL_URL` — исходный адрес Supabase. Он нужен, чтобы ссылки на фото из Storage (в базе они хранятся с доменом `*.supabase.co`) переписывались на прокси и открывались там, где `supabase.co` заблокирован. Новые фото в базу сохраняются в исходном (каноничном) виде.

> `anon`/publishable key — публичный ключ, его не нужно скрывать. `service_role`/secret key в сайт и репозиторий не добавляйте никогда.

---

## Прокси на Netlify (если `supabase.co` блокируется)

В папке [`proxy/`](proxy/) лежит готовая Netlify Function: путь `/sb/*` перенаправляет запросы (REST, Auth, Storage) на `SUPABASE_UPSTREAM_URL`, сохраняя CORS и заголовки.

Деплой из папки `proxy/`:

```powershell
cd proxy
npx netlify-cli login
npx netlify-cli sites:create --name zabeg-2027-proxy --account-slug <ваш-team-slug>
npx netlify-cli env:set SUPABASE_UPSTREAM_URL --value "https://ваш-проект.supabase.co"
npx netlify-cli deploy --prod --dir public
```

После деплоя адрес сайта Netlify будет вида `https://zabeg-2027-proxy.netlify.app`. Тогда в `.env.local` и GitHub Secrets указывайте:

- `VITE_SUPABASE_URL` = `https://zabeg-2027-proxy.netlify.app/sb`
- `VITE_SUPABASE_CANONICAL_URL` = `https://ваш-проект.supabase.co`

Проверка прокси:

```powershell
curl -X POST "https://zabeg-2027-proxy.netlify.app/sb/rest/v1/rpc/get_public_bootstrap" `
  -H "apikey: <anon-key>" -H "Authorization: Bearer <anon-key>" `
  -H "Content-Type: application/json" -d "{}"
```

Если Netlify-адрес тоже окажется недоступен у части операторов, прокси можно перенести на Vercel, Deno Deploy, Cloudflare Worker или российский хостинг — фронтенду достаточно поменять `VITE_SUPABASE_URL`.

---

## Деплой на GitHub Pages

1. Создайте публичный репозиторий `zabeg-2027` и запушьте ветку `main`.
2. **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. **Settings → Secrets and variables → Actions** добавьте:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SUPABASE_CANONICAL_URL`
4. Запушьте в `main` или запустите workflow **Deploy to GitHub Pages** вручную.

Workflow [`deploy.yml`](.github/workflows/deploy.yml) собирает проект и публикует `dist`. Сборка использует относительные пути (`base: './'`) и hash-роутинг, поэтому сайт работает в подпапке GitHub Pages.

Workflow [`keepalive.yml`](.github/workflows/keepalive.yml) ежедневно делает POST к `$VITE_SUPABASE_URL/rest/v1/rpc/get_public_bootstrap`, чтобы бесплатный проект Supabase не засыпал.

---

## Страницы и возможности

| Адрес | Что там |
|---|---|
| `#/` | Стартовая: выбор себя, лидеры на дорожке, командная цель, последние шаги. После входа — «Моя дорожка»: прогресс, цели, отчёты, лидеры, командная цель |
| `#/stadium` | Большая дорожка: все бегуны, фильтры «Все цели / Профессиональные / Личные», поиск, переход в профиль |
| `#/feed` | Лента успехов: отчёты коллег, фильтры по финишам, группам и категориям, реакции поддержки |
| `#/profile/:id` | Профиль бегуна: прогресс, статистика, бейджи, цели, отчёты |
| `#/admin` | Админка: обзор, сотрудники, цели, отчёты, настройки |

**Цели:** числовые (книги, километры, рубли, встречи) и чек-листы этапов (до 20 шагов). Категории: карьера, обучение, финансы, здоровье и спорт, хобби и творчество, личное. Прогресс бегуна — среднее по его целям; на дорожке можно переключать подсчёт по всем, профессиональным или личным целям.

**Отчёты:** обновление значения или отметка этапов + комментарий + настроение. Отчёт попадает в ленту, двигает бегунка и при завершении цели запускает конфетти.

**Поддержка:** реакции 👏 🔥 💪 ❤️ на отчёты, серия недель 🔥, 8 бейджей, командная цель по числу завершённых целей.

**Финал:** в админке → Настройки → «Зажечь финал». Создание/изменение целей и отчёты замораживаются, реакции остаются.

---

## Структура проекта

```
src/
  App.tsx                 маршруты, гейт выбора бегуна, ScrollToTop
  config.ts               env, определение demo/supabase
  types.ts                типы данных и AppApi
  context/AppContext.tsx  состояние сессии бегуна, цели, отчёты, реакции
  data/
    categories.ts         категории и группы
    moods.ts              настроения, реакции, бейджи
    demoSeed.ts           демо-данные (12 бегунов, 31 цель, 85 отчётов)
  lib/
    api.ts                выбор localApi / supabaseApi
    supabase.ts           клиент Supabase
    supabaseApi.ts        RPC, CRUD, админка, Storage
    localApi.ts           демо-реализация AppApi (localStorage)
    logic.ts              прогресс, статистика, стрик, бейджи
    urls.ts               переписывание ссылок на фото через прокси
    format.ts, image.ts   форматирование, сжатие фото
  hooks/                  useCountdown, useReducedMotion, useDebouncedValue
  components/             Avatar, GoalCard, StadiumTrack, UpdateCard, модалки, формы
  pages/                  Welcome, Home, Stadium, Feed, Profile, Admin
  pages/admin/            Обзор, Сотрудники, Цели, Отчёты, Настройки
  styles/                 base, layout, components, track, pages, admin
supabase/
  schema.sql              таблицы, RLS, RPC, Storage, гранты
  tests/stub.sql          заглушки Supabase для локального Postgres/PGlite
  tests/test.sql          SQL-тесты (проверки RPC, прав, RLS, бейджей)
scripts/
  pglite-test.mjs         запуск SQL-тестов в PGlite
  qa.mjs                  мобильный и десктопный QA-сценарий (Playwright + Edge)
proxy/                    Netlify Function для прокси Supabase
.github/workflows/        deploy.yml, keepalive.yml
```

---

## SQL-тесты

```powershell
npm run test:sql
```

Скрипт создаёт PGlite (Postgres в WASM), применяет заглушки, дважды выполняет `supabase/schema.sql` (проверка идемпотентности) и прогоняет `supabase/tests/test.sql`:

- создание числовых целей и чек-листов, валидация, лимит целей;
- отчёты о прогрессе, завершение целей, бейджи и стрик;
- реакции (добавление, снятие, запрет поддерживать себя);
- лента с фильтрами, профиль, bootstrap-статистика;
- удаление своих целей и каскады;
- финальный режим (запрет изменений);
- RLS: `anon` не читает таблицы, администратор видит всё, не-админ — ничего;
- bucket `avatars` и гранты на публичные RPC.

---

## QA-сценарий

`scripts/qa.mjs` запускает headless Edge (Playwright Core):

- мобильный профиль 390×844: стартовая, выбор бегуна, главная, цели, дорожка, лента, профиль, вход в админку, обзор;
- десктоп 1440×1000: стартовая, главная, дорожка, отчёт о прогрессе с закрытием цели, реакция на чужой отчёт;
- проверяет отсутствие ошибок в консоли и горизонтального переполнения, сохраняет скриншоты в `qa-shots/`.

```powershell
npm run preview -- --host 127.0.0.1 --port 4174 --strictPort
# в другом терминале:
node scripts/qa.mjs
```
