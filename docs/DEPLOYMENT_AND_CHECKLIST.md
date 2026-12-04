# Deployment, Environment & Production Readiness Checklist

## 1. Environment Variables (`.env.local` & Hosting Provider Settings)

Keep database credentials, admin passwords, session secrets, and service-account
keys in server-side environment variables; never prefix them with
`NEXT_PUBLIC_`. Rotate any credential Netlify reports as exposed before
redeploying; never mark passwords or other credentials as non-sensitive.
`MONGODB_DB` is a database name, not a credential, and is excluded from
Netlify secret scanning in `netlify.toml`.

```env
NEXT_PUBLIC_SITE_URL=https://drmilletz.com
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
MONGODB_DB=drmillets
ADMIN_SESSION_SECRET=replace-with-a-long-random-secret
TEMP_ADMIN_EMAIL=admin@example.com

# Optional Google Sheets Sync Webhook / Service Account
GOOGLE_SHEETS_SPREADSHEET_ID=
GOOGLE_SHEETS_WEBHOOK_URL=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=
```

## 2. Database Setup (MongoDB)

1. Create a MongoDB Atlas cluster and database user.
2. Add the cluster URI and database name to `.env.local`.
3. Set a unique `ADMIN_SESSION_SECRET`.
4. For first-time setup, set a unique `TEMP_ADMIN_EMAIL` and
   `TEMP_ADMIN_PASSWORD` in the server-side environment. In Netlify, give
   `TEMP_ADMIN_PASSWORD` the Functions scope only, not the Builds scope. Do not
   use a sample password or commit the value.
5. Restart the application and sign in from `/login`.
6. In Admin > Store Settings > Admin Login & Password, replace the bootstrap credentials. The new password is stored as a salted hash, and this signs out other active sessions.
   Once the permanent credential is stored in MongoDB, remove `TEMP_ADMIN_EMAIL`
   and `TEMP_ADMIN_PASSWORD` from the hosting environment.
7. Manage additional accounts in Registered Admin Emails. Admins must re-enter their current password to add or remove accounts; the signed-in and final admin accounts cannot be deleted.

## 3. Hosting, CDN & Security (Vercel + Cloudflare)

- Deploy repository to **Vercel** (`vercel.json` included).
- Place **Cloudflare** DNS proxy in front of your custom domain for WAF, DDoS mitigation, TLS, and edge asset caching.
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) are enforced in `next.config.ts`.
- Enable automated daily MongoDB Atlas backups.

## 4. Scalability & Load Testing (~1,000 Concurrent Users)

- For multi-instance edge rate limiting beyond single-node memory (`src/lib/security/rate-limit.ts`), swap the bucket store to Upstash Redis.
- Run a k6 or Artillery load test against `/`, `/shop`, `/api/products`, and `/api/orders` before launch to validate pool sizing and Vercel concurrency limits.

## 5. Pre-Launch Verification Checklist

- [ ] `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass cleanly.
- [ ] All homepage sections, filters, variants, cart persistence, and guest checkout tested across mobile, tablet, and desktop viewports.
- [ ] Location autofill (`Use Current Location`) tested with permission allowed and permission denied (manual fallback works).
- [ ] Order placement verified in PostgreSQL (`orders`, `order_items`), stock decremented, and `sync_jobs` completed.
- [ ] Filtered Excel `.xlsx` order export tested from Admin Dashboard.
- [ ] `robots.txt` and `sitemap.xml` verified.
