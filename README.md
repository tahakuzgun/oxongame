# OxonGames

TypeScript monorepo for a web-first OxonGames admin system and read-only Expo mobile app.

## Local Setup

1. Start XAMPP MySQL.
2. Create a database named `oxongames`.
3. Import `database/schema.sql`.
4. Copy `.env.example` to `.env.local` inside `apps/admin` and fill values.
5. Install packages:

```bash
npm install
```

6. Seed local data:

```bash
npm run db:seed
```

7. Start admin:

```bash
npm run dev:admin
```

Default local login after seeding:

- Email: `admin@oxon.local`
- Password: `admin123`

## Mobile

The mobile app is read-only. Start it with Expo tunnel:

```bash
npm run dev:mobile
```
