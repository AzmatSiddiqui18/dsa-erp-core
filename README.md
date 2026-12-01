# Enterprise ERP Core — Data Structures in a Business Application

A role-aware ERP-style web application that organizes inventory, employee hierarchy and financial transactions into three operational modules. The project uses Supabase for authentication and persistence, while instrumenting selected data-structure operations and displaying their execution records in a live proof panel.

## Modules

### Dashboard
- KPI cards for inventory, employee and transaction counts.
- Low-stock summary.
- Navigation into Inventory, HR and Finance.
- DSA execution proof panel with recent operation logs and timing metadata.

### Inventory management
- Inventory records with SKU, category, price, stock and reorder threshold.
- Prefix search across item name, SKU and category.
- Low-stock urgency ranking.
- Operation metadata written to the `dsa_logs` table.

### Human resources
- Employee records with manager relationships.
- Hierarchical reporting model and DFS-oriented aggregation.
- Role-aware navigation and data access.

### Finance & ledger
- Transaction list and summary totals.
- A manually implemented **Fenwick Tree (Binary Indexed Tree)** for cumulative-sum queries.
- O(log n) point updates and prefix-sum queries.
- Execution timing logged for the proof panel.

## Data structures and implementation notes

The project exposes seven algorithm concepts in its DSA proof panel:

| Concept | Intended application |
|---|---|
| HashMap | Inventory/order lookup |
| Trie | Prefix-search concept |
| Min-Heap | Reorder-priority concept |
| DFS | Employee hierarchy traversal |
| Fenwick Tree | Transaction cumulative sums |
| Topological Sort | Dependency ordering concept |
| Union-Find | Group/department connectivity concept |

**Implementation precision:** the Finance module contains an explicit Fenwick Tree implementation. In the current Inventory code, the operation labelled Trie search is implemented as an array prefix filter using `startsWith`, and the reorder-priority operation sorts the filtered list rather than using a heap data structure. The proof panel is an instrumentation/teaching surface; labels should not be mistaken for a claim that every listed structure is fully implemented as a dedicated data structure.

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS + shadcn/ui
- React Router
- TanStack Query
- Supabase PostgreSQL, Auth and Realtime
- Lucide icons

## Data model

The generated Supabase types include these core tables:

- `profiles`, `user_roles`
- `departments`, `employees`
- `warehouses`, `inventory_items`
- `orders`
- `accounts`, `transactions`
- `dsa_logs`

Roles include `admin`, `hr_manager`, `inventory_manager`, `finance_manager` and `employee`. Access-control policies should be reviewed in the Supabase project before deploying with real data.

## Run locally

### Requirements

- Node.js 18+
- npm
- A Supabase project

```bash
git clone https://github.com/AzmatSiddiqui18/dsa-erp-core.git
cd dsa-erp-core
npm install
```

Configure the local environment using your own Supabase project URL and public anon key. Keep service-role keys server-side and never commit secrets.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Start the app:

```bash
npm run dev
```

## Routes

| Route | Module |
|---|---|
| `/auth` | Authentication |
| `/` and `/dashboard` | ERP dashboard |
| `/inventory` | Inventory and reorder ranking |
| `/hr` | Employee hierarchy |
| `/finance` | Transactions and Fenwick Tree totals |

## Repository map

```text
src/
├── components/
│   ├── DSAProofPanel.tsx
│   └── SeedDataButton.tsx
├── pages/
│   ├── Dashboard.tsx
│   ├── Inventory.tsx
│   ├── HR.tsx
│   └── Finance.tsx
├── integrations/supabase/   # Supabase client and generated database types
├── hooks/                   # Auth and role hooks
└── App.tsx                  # Providers and routes
```

## Engineering focus

This project is most useful as a demonstration of connecting core CS concepts to business workflows: hierarchy traversal in HR, prefix filtering and reorder ranking in inventory, cumulative queries in finance, and observability for algorithm operations.
