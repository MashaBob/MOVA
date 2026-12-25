# MOVA

Browser-based language learning platform. Native JavaScript and ES modules, Supabase backend, Vercel deployment. No bundler required.

## Staging

[Lesson preview and Supabase setup](docs/staging.md). Build the site before serving it. Without test settings the preview runs with per-tab lesson data and no API access.

```sh
node staging/build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

## Developer entry points
- [Architecture (RU)](docs/architecture-ru.md)
- [Learning engine and data contracts](docs/learning-engine.md)
- [Developer runbook and release checklist](docs/developer-runbook.md)

## Checks
Use Node.js 22:
```sh
node --test tests/*.test.mjs
```
GitHub Actions also checks JavaScript syntax. Never treat passing unit tests as proof of authenticated browser behavior.

Production: https://heymova.com
