# MOVA

Browser-based language learning platform. Native JavaScript and ES modules, Supabase backend, Vercel deployment. No bundler required.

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
