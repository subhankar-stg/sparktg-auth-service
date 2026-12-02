# sparktg-auth-service

Minimal Express + MongoDB backend for the SparkTG Mail Builder — handles **auth** (login) and **user management** (CRUD). All other routes already have backend implementations in the Next.js app.

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/v1/admin/composer/login` | — | Email + password → JWT token |
| GET | `/v1/admin/composer/users` | admin | List all users |
| POST | `/v1/admin/composer/users` | admin | Create user |
| PATCH | `/v1/admin/composer/users` | admin | Update role / active flag |
| DELETE | `/v1/admin/composer/users` | admin | Delete user |
| GET | `/health` | — | Health check |

Auth is passed as `x-admin-token: <jwt>` header (same token the Next.js app issues).

---

## Local development

```bash
cd sparktg-auth-service
npm install
cp .env.example .env
# Edit .env — set MONGODB_URI and SPARKTG_JWT_SECRET
npm start
```

The server starts on `http://localhost:3002`.

---

## Deploy on Railway (free)

Railway gives **$5/month** in free credits — more than enough for a small service.

### 1. MongoDB Atlas (free database)

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) → **Create a free cluster** (M0, 512 MB).
2. Create a database user: **Database Access** → Add New Database User.
3. Allow your IP (or `0.0.0.0/0` for Railway): **Network Access** → Add IP Address.
4. Click **Connect** → **Drivers** → copy the connection string:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/sparktg-auth?retryWrites=true&w=majority
   ```

### 2. Push code to GitHub

```bash
git init
git add .
git commit -m "initial commit"
gh repo create sparktg-auth-service --public --source=. --push
```

### 3. Deploy on Railway

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Select your `sparktg-auth-service` repo.
3. Railway auto-detects Node.js and runs `npm start`.
4. Go to **Variables** and add:

   | Key | Value |
   |-----|-------|
   | `MONGODB_URI` | your Atlas connection string |
   | `SPARKTG_JWT_SECRET` | **must match** `SPARKTG_JWT_SECRET` in your Next.js app |
   | `PORT` | (Railway sets this automatically — leave blank) |

5. Go to **Settings** → **Networking** → **Generate Domain** to get a public URL like `https://sparktg-auth-service.up.railway.app`.

### 4. Migrate existing users

Copy `sparktg-users.json` from the Next.js project, then run:

```bash
MONGODB_URI="mongodb+srv://..." node scripts/migrate.js /path/to/sparktg-users.json
```

This inserts all users with their existing bcrypt hashes — no passwords are changed.

### 5. Wire up the Next.js app

Add to your Next.js hosting environment (Vercel / Railway / wherever):

```
SPARKTG_API_BASE=https://sparktg-auth-service.up.railway.app
SPARKTG_JWT_SECRET=<same secret as above>
```

When `SPARKTG_API_BASE` is set, the Next.js auth and users API routes automatically proxy to this service instead of reading from the JSON file.

---

## JWT compatibility

This service uses the **same HMAC-SHA256 token format** as the Next.js `tokenStore.js` — no library, same encoding. As long as `SPARKTG_JWT_SECRET` matches on both sides, tokens issued by either service are accepted by the other.
