# upload_thing

Password-protected file and text sharing. Everything can delete itself on a timer.

- `frontend`: Next.js, shadcn/ui (Base UI), Hugeicons
- `backend`: Hono on Cloudflare Workers, D1 for file details, a private Backblaze B2 bucket for contents

## Run locally

1. In Backblaze, create a **private** bucket and an application key limited to it (read and write).
2. Copy `backend/.dev.vars.example` to `backend/.dev.vars` and fill it in. `B2_ENDPOINT` needs the `https://`.
3. Start both apps:

```sh
cd backend && npm install && npm run db:local && npm run dev    # http://localhost:5173
cd frontend && npm install && npm run dev                       # http://localhost:3000
```

Locally the cleanup job does not run on a schedule. Expired files disappear from the app on time, but to delete
them from B2 open http://localhost:5173/cdn-cgi/local/scheduled.

## Deploy

```sh
cd backend
npx cf auth login
npx cf d1 create                        # see --help; put the new ID in cloudflare.config.ts
npx cf d1 migrations apply <DATABASE_ID>
npx cf deploy --secrets-file .env.production   # same keys as .dev.vars, gitignored
```

Vercel deploys `frontend` on every push to `main`. The Worker URL is set in `frontend/.env.production`.

## Good to know

- Deletes send the B2 version ID. A plain S3 delete only hides a file in B2, and it would keep using storage.
- Files are limited to 64 MB because they pass through the Worker, which accepts 100 MB per request on the free plan.
- `npm test` in `backend` covers the timer rules.
