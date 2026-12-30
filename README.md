# Smart Channels Warehouse Management System

نموذج محلي تجريبي لإدارة الصرف والاسترجاع بين مستودعي الرياض وجدة والمشاريع. البيانات مؤقتة ومشتركة بين جلسات عملية الخادم الواحدة. يمنع إدخال بيانات حقيقية.

## Local preview

Use Node 24. From the repository root run:

    npm ci
    npm test
    npm run typecheck
    npm run build
    npm start

Open http://127.0.0.1:3000. For development use npm run dev instead of build/start.
No credentials, network database, or migration commands are needed. The first API call boots a temporary PostgreSQL instance via PGlite. Restart to reset. This demo has no authentication and must stay local.

## Try it

Search SC-000001 or IMEI suffix 00001. Select radio, return one unit from Falcons, and choose a destination. The project balance drops from 50 to 49. Available stock stays at 100 until inspection. Issue another serial from available stock or return the remaining project balance. Use refresh to see changes made in another tab.

Read [scope](docs/REQUIREMENTS.md), [design](docs/ARCHITECTURE.md) and [delivery status](docs/PROGRESS.md) before adding features.
