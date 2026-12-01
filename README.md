<div align="center">

<img src="./assets/dsa-erp-core-banner.svg" alt="DSA ERP Core project banner" width="100%"/>

</div>

<div align="center">

# DSA ERP Core

**An ERP-style dashboard connecting business workflows with data-structure concepts.**

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vite.dev/) [![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)

<img src="https://skillicons.dev/icons?i=react,ts,vite,tailwind,supabase,postgres" alt="React, TypeScript, Vite, Tailwind CSS, Supabase and PostgreSQL" />

</div>

## Local preview

![DSA ERP sign-in screen](./screenshots/homepage.png)

This capture verifies the frontend renders locally. It uses placeholder Supabase settings only; authentication and database-backed workflows require a configured Supabase project.

## Modules

| Module | Main workflow |
|---|---|
| Dashboard | KPIs, low-stock summary and DSA operation log |
| Inventory | SKU catalogue, prefix filtering and reorder view |
| HR | Employee records and reporting hierarchy |
| Finance | Transaction ledger and cumulative totals |

## Data structures

- **Fenwick Tree:** implemented for point updates and prefix-sum queries in Finance.
- **DFS:** used for employee hierarchy traversal.
- Other labels in the proof panel are teaching/instrumentation concepts; not every label maps to a dedicated implementation. Inventory prefix filtering uses startsWith, and reorder ranking uses sorting.

## Run locally

**Requirements:** Node.js 18+, npm, Supabase project.

~~~bash
git clone https://github.com/AzmatSiddiqui18/dsa-erp-core.git
cd dsa-erp-core
npm install
~~~

Create **.env.local**:

~~~env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
~~~

Run **supabase/schema.sql** in the Supabase SQL Editor, then:

~~~bash
npm run dev
npm run build
npm run lint
~~~

Open http://localhost:5173.

## Project layout

~~~text
src/
├── components/       # Dashboard widgets and DSA proof panel
├── hooks/            # Authentication and role hooks
├── integrations/     # Supabase client and generated types
└── pages/            # Dashboard, Inventory, HR and Finance
supabase/
└── schema.sql        # Database schema and policies
~~~

## Deploy

The Vite frontend can be deployed to Vercel. Set the two Vite variables and configure the matching Supabase project/schema separately.

**Before production:** review Supabase Row Level Security policies and role permissions. Use demo data until authorization has been audited.
