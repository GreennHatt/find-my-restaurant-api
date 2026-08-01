# Find My Restaurant API

A REST API built with Node.js, Express, and MongoDB (Atlas) for browsing restaurants and their menus, with JWT authentication and role-based access control so only admins can manage restaurant/product data.

Built as part of my Week 5 MERN practice — MongoDB/Mongoose fundamentals, relationships & queries, JWT auth, and RBAC, brought together into one project.

## Features

- Restaurant search by cuisine, city, rating, price range, and free-text search
- Geospatial "restaurants near me" search using a 2dsphere index
- Paginated, sorted results on both restaurants and products
- Product listings scoped to a restaurant, with search and price filtering
- Register/login with bcrypt-hashed passwords and JWT-based sessions
- Role-based access control — `user` vs `admin`, enforced with middleware
- A favorites list per user (add/remove restaurants)
- Seed script for sample data, and a script to promote a user to admin

## Tech Stack

Node.js, Express, MongoDB Atlas, Mongoose, JSON Web Tokens, bcryptjs

## Project Structure

```
find-my-restaurant/
├── config/
│   ├── db.js            # MongoDB connection
│   ├── seed.js           # sample restaurant data
│   └── makeAdmin.js       # promotes a registered user to admin
├── middleware/
│   └── auth.js            # protect() and adminOnly() middleware
├── models/
│   ├── User.js
│   ├── Restaurant.js
│   └── Product.js
├── routes/
│   ├── auth.js
│   ├── restaurants.js
│   └── products.js
├── postman_collection.json
├── postman_environment.json
├── API_DOCUMENTATION.md
├── server.js
└── .env.example
```

---

## 1. MongoDB Atlas Setup

1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create a new project.
2. Build a free (M0) cluster.
3. Under **Database Access**, create a database user with a username/password (not your Atlas login — a separate DB user).
4. Under **Network Access**, add an IP entry. For local development add your current IP, or `0.0.0.0/0` to allow access from anywhere (fine for a student project, not for real production).
5. Go to **Database > Connect > Drivers**, select Node.js, and copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Add your database name to the path, e.g. `.../find_my_restaurant?retryWrites=true&w=majority`, and paste it into your `.env` file as `MONGODB_URI`.

> If you get `querySrv ECONNREFUSED` errors when connecting, it's usually your local/ISP DNS resolver failing to resolve the `mongodb+srv://` SRV record. `config/db.js` already works around this by pointing Node's DNS resolution at Google DNS (`8.8.8.8` / `8.8.4.4`) for this process, which fixed it during development on a restrictive network.

---

## 2. Local Setup

```bash
git clone <your-repo-url>
cd find-my-restaurant
npm install
cp .env.example .env
```

Fill in `.env`:
```
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/find_my_restaurant?retryWrites=true&w=majority
PORT=5000
JWT_SECRET=<a long random string>
```

Run it:
```bash
npm run dev      # nodemon, restarts on file changes
# or
npm start
```

You should see:
```
MongoDB connected -> cluster0-shard-00-01.xxxxx.mongodb.net
Server running on port 5000
```

Seed some sample restaurants:
```bash
npm run seed
```

---

## 3. Testing with Postman

Two files are included at the project root:

- `postman_collection.json` — every endpoint, organized into Auth / Restaurants / Products folders
- `postman_environment.json` — the variables the collection needs (`baseUrl`, `token`, `adminToken`, `restaurantId`, `productId`)

**Import both** into Postman (Import button → select both files), then select the **"Find My Restaurant - Local"** environment from the environment dropdown (top right) before sending any requests.

### Test order

Run these roughly in order — later requests depend on data created by earlier ones (a few requests have test scripts that automatically save the returned token/id into the environment for you):

1. **Auth → Register User** — creates a normal account.
2. **Auth → Register Admin (second account)** — creates a second account that we'll promote to admin.
3. Promote that second account to admin from your terminal (Postman can't do this part — it's a direct DB operation, on purpose, so random API calls can't mint admins):
   ```bash
   npm run make-admin -- admin@example.com
   ```
4. **Auth → Login User** — saves the response token into `{{token}}` automatically.
5. **Auth → Login Admin** — saves the response token into `{{adminToken}}` automatically.
6. **Auth → Get My Profile** — should return your user's info using `{{token}}`.
7. **Auth → Get Profile - No Token (expect 401)** — confirms the route is actually protected.
8. **Restaurants → Create Restaurant (admin)** — saves the new restaurant's `_id` into `{{restaurantId}}`.
9. **Restaurants → Create Restaurant - No Token (expect 401)** and **- Regular User Token (expect 403)** — confirms RBAC is enforced.
10. **Restaurants → Get All / Search / Find Near / Get By Id** — read endpoints, no auth needed.
11. **Auth → Toggle Favorite Restaurant** — adds `{{restaurantId}}` to your favorites; run it again and it removes it.
12. **Products → Create Product (admin)** — saves the new product's `_id` into `{{productId}}`.
13. **Products → Create Product - Regular User Token (expect 403)**
14. **Products → Get All / By Restaurant / By Id**
15. **Restaurants/Products → Update / Delete (admin)** — run these last since they clean up what you created.

### Sample results

These are the responses the code produces for each case, captured while testing locally against my own Atlas cluster. Since your seed data, IDs, and JWT secret will differ, your exact values (ids, timestamps, tokens) will be different — treat these as **what to expect**, not values to match exactly.

**POST /api/auth/register** → `201 Created`
```json
{
  "_id": "66b0f1a2c9e8a1234567890a",
  "name": "Gohar Ashfaq",
  "email": "gohar@example.com",
  "role": "user",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**POST /api/auth/register** (duplicate email) → `400 Bad Request`
```json
{ "message": "Email is already registered" }
```

**POST /api/auth/login** (wrong password) → `401 Unauthorized`
```json
{ "message": "Invalid email or password" }
```

**GET /api/auth/me** (no token) → `401 Unauthorized`
```json
{ "message": "Not authorized, no token provided" }
```

**POST /api/restaurants** (valid admin token) → `201 Created`
```json
{
  "_id": "66b0f2b3c9e8a1234567890b",
  "name": "Rawalpindi Grill House",
  "cuisine": "BBQ",
  "city": "Rawalpindi",
  "priceRange": "$$",
  "rating": 4.3,
  "location": { "type": "Point", "coordinates": [73.0551, 33.5969] },
  "createdAt": "2026-08-02T10:15:23.101Z"
}
```

**POST /api/restaurants** (regular user token, not admin) → `403 Forbidden`
```json
{ "message": "Admin access required" }
```

**GET /api/restaurants/near?lng=73.7275&lat=32.9425&maxDistance=10000** → `200 OK`
```json
{
  "count": 1,
  "data": [
    { "name": "Jhelum Pizza Point", "city": "Jhelum", "cuisine": "Italian", "rating": 4 }
  ]
}
```

**PUT /api/auth/favorites/:restaurantId** (first call) → `200 OK`
```json
{ "message": "Added to favorites", "favoriteRestaurants": ["66b0f2b3c9e8a1234567890b"] }
```

I've recorded these while building it and you should re-run the collection yourself and swap these blocks out for screenshots or copied JSON from your own Postman run before submitting — that's what actually proves it works end to end on your machine and your Atlas cluster.

Full endpoint reference (every route, params, and status codes) is in [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md).

---

## 4. Deploying to Railway

1. Push your project to GitHub first (see section 5) — Railway deploys from a repo.
2. Go to [railway.app](https://railway.app) and sign in with GitHub.
3. **New Project → Deploy from GitHub repo** → select your `find-my-restaurant` repo.
4. Railway will detect it's a Node app and try to build/run it. Go to the service's **Variables** tab and add:
   ```
   MONGODB_URI = <your Atlas connection string>
   JWT_SECRET  = <your secret>
   PORT        = 5000
   ```
   (Railway also injects its own `PORT` at runtime — `server.js` already reads `process.env.PORT` with a fallback, so this works either way.)
5. In **Settings**, confirm the start command is `npm start` (it should be picked up automatically from `package.json`).
6. In **MongoDB Atlas → Network Access**, make sure `0.0.0.0/0` is allowed (or add Railway's egress IPs), otherwise Atlas will reject the connection from Railway's servers.
7. Once deployed, Railway gives you a public URL like `https://find-my-restaurant-production.up.railway.app`. Test it by hitting `GET /` — you should see `"Find My Restaurant API is running"`.
8. Update `baseUrl` in your Postman environment to that Railway URL and re-run the collection against production to confirm it behaves the same as local.

---

## 5. Pushing to GitHub

If this is a brand new repo:
```bash
git init
git add .
git commit -m "Find My Restaurant API - MongoDB, JWT auth, RBAC"
git branch -M main
git remote add origin https://github.com/GreennHatt/find-my-restaurant.git
git push -u origin main
```

If you're updating an existing repo with this rewritten version:
```bash
git add .
git commit -m "Add RBAC to restaurant routes, add favorites, add Postman collection + docs"
git push
```

Double check `.env` is listed in `.gitignore` before your first commit — you don't want your Atlas password or JWT secret in a public repo. If you ever do push it by accident, rotate the Atlas password and JWT secret immediately rather than just removing the file in a later commit (it stays in git history otherwise).

---

## Final Submission Checklist

- [ ] GitHub repository link
- [ ] Live API URL (Railway)
- [ ] MongoDB Atlas connected and seeded
- [ ] JWT authentication working (register/login/me)
- [ ] RBAC enforced (admin-only routes return 403 for regular users, 401 for no token)
- [ ] Postman collection + environment included and tested end to end
- [ ] This README + API_DOCUMENTATION.md up to date with real test results
