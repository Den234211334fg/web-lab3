# AlarmWave — Лабораторна робота №3

**ПІБ студента:** Дерлюк Денис  
**Група:** КВ-31  
**Назва роботи:** Лабораторна робота №3 — Розробка Web-додатка засобами Vue.js  
**Завдання:** Адаптація ЛР№2 до Vue 3 (CDN) + Node.js + Express + SQLite  

**Звіт (Google Drive):** _(вставте посилання)_

---

## Структура проєкту

```
alarmwave/
├── server/
│   ├── index.js       # Express сервер + REST API
│   ├── db.js          # SQLite підключення і схема БД
│   └── package.json
├── client/
│   └── index.html     # Vue 3 CDN — весь клієнт в одному файлі
└── readme.md
```

## Запуск

```bash
cd server
npm install
npm start
```

Відкрити у браузері: **http://localhost:3000**

Сервер одночасно:
- роздає статичний клієнт (`client/index.html`)
- обслуговує REST API на `/api/...`

## API ендпоінти

| Метод  | URL                 | Опис                    |
|--------|---------------------|-------------------------|
| POST   | /api/auth/register  | Реєстрація              |
| POST   | /api/auth/login     | Вхід                    |
| PATCH  | /api/auth/profile   | Оновлення профілю       |
| GET    | /api/alarms         | Список будильників      |
| POST   | /api/alarms         | Створити будильник      |
| PATCH  | /api/alarms/:id     | Оновити будильник       |
| DELETE | /api/alarms/:id     | Видалити будильник      |

## Технологічний стек

- **Vue 3** (CDN, без збірника) — реактивний UI
- **Node.js + Express** — сервер і REST API
- **SQLite** (better-sqlite3) — база даних
- **Fetch API** — HTTP запити з клієнта
- **Bootstrap 5** — стилі та компоненти
