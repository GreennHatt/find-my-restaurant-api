# API Documentation — Find My Restaurant

Base URL (local): `http://localhost:5000`
Base URL (production): your Railway URL, e.g. `https://find-my-restaurant-production.up.railway.app`

Auth is done via `Authorization: Bearer <token>` headers. Tokens are returned from register/login and expire after 7 days.

---

## Auth Routes (`/api/auth`)

### POST /api/auth/register
Creates a new user. Public.

**Body**
```json
{ "name": "Gohar Ashfaq", "email": "gohar@example.com", "password": "password123" }
```

| Status | Meaning |
|---|---|
| 201 | User created, returns user info + token |
| 400 | Missing fields, or email already registered |

---

### POST /api/auth/login
Logs in an existing user. Public.

**Body**
```json
{ "email": "gohar@example.com", "password": "password123" }
```

| Status | Meaning |
|---|---|
| 200 | Returns user info + token |
| 400 | Missing email or password |
| 401 | Wrong email or password |

---

### GET /api/auth/me
Returns the logged-in user's profile, with favorite restaurants populated. **Requires token.**

| Status | Meaning |
|---|---|
| 200 | User profile returned |
| 401 | No token, or token invalid/expired |

---

### PUT /api/auth/me
Updates your display name. **Requires token.**

**Body**
```json
{ "name": "New Name" }
```

| Status | Meaning |
|---|---|
| 200 | Updated profile returned |
| 400 | No `name` provided |
| 401 | No token / invalid token |

---

### PUT /api/auth/favorites/:restaurantId
Toggles a restaurant in or out of your favorites list. **Requires token.**

| Status | Meaning |
|---|---|
| 200 | Toggled, returns updated favorites list |
| 401 | No token / invalid token |
| 404 | Restaurant doesn't exist |

---

## Restaurant Routes (`/api/restaurants`)

### GET /api/restaurants
Public. Supports query params:

| Param | Example | Effect |
|---|---|---|
| `search` | `?search=pizza` | text search on name/cuisine/city |
| `cuisine` | `?cuisine=Italian` | case-insensitive match |
| `city` | `?city=Lahore` | case-insensitive match |
| `minRating` | `?minRating=4` | rating >= value |
| `priceRange` | `?priceRange=$$` | exact match |
| `page` | `?page=2` | pagination, default 1 |
| `limit` | `?limit=5` | results per page, default 10 |

**Response**
```json
{ "count": 5, "total": 12, "page": 1, "totalPages": 3, "data": [ /* restaurants */ ] }
```

---

### GET /api/restaurants/near
Public. Geospatial search using the 2dsphere index.

| Param | Required | Example |
|---|---|---|
| `lng` | yes | `73.7275` |
| `lat` | yes | `32.9425` |
| `maxDistance` | no (default 5000) | meters |

| Status | Meaning |
|---|---|
| 200 | Returns nearby restaurants, closest first |
| 400 | Missing `lng` or `lat` |

---

### GET /api/restaurants/:id
Public.

| Status | Meaning |
|---|---|
| 200 | Restaurant found |
| 404 | No restaurant with that id |

---

### POST /api/restaurants
**Admin only.**

**Body**
```json
{
  "name": "Rawalpindi Grill House",
  "cuisine": "BBQ",
  "city": "Rawalpindi",
  "address": "Saddar, Rawalpindi",
  "priceRange": "$$",
  "rating": 4.3,
  "location": { "type": "Point", "coordinates": [73.0551, 33.5969] }
}
```

| Status | Meaning |
|---|---|
| 201 | Restaurant created |
| 400 | Validation error (e.g. missing name/cuisine/city) |
| 401 | No token provided |
| 403 | Token valid but user isn't an admin |

---

### PUT /api/restaurants/:id
**Admin only.** Same body shape as create, partial updates allowed.

| Status | Meaning |
|---|---|
| 200 | Updated restaurant returned |
| 400 | Validation error |
| 401 / 403 | Auth failures, same as above |
| 404 | Restaurant doesn't exist |

---

### DELETE /api/restaurants/:id
**Admin only.**

| Status | Meaning |
|---|---|
| 200 | Deleted |
| 401 / 403 | Auth failures |
| 404 | Restaurant doesn't exist |

---

## Product Routes (`/api/products`)

### GET /api/products
Public. Supports query params:

| Param | Example | Effect |
|---|---|---|
| `restaurant` | `?restaurant=<id>` | products belonging to one restaurant |
| `category` | `?category=Beverages` | case-insensitive match |
| `search` | `?search=burger` | text search on name/category |
| `maxPrice` | `?maxPrice=1000` | price <= value |
| `page` / `limit` | `?page=1&limit=10` | pagination |

Each product's `restaurant` field is populated with `name`, `city`, `cuisine`.

---

### GET /api/products/:id
Public.

| Status | Meaning |
|---|---|
| 200 | Product found (restaurant populated) |
| 404 | No product with that id |

---

### POST /api/products
**Admin only.**

**Body**
```json
{
  "name": "Seekh Kabab Platter",
  "description": "Beef seekh kabab with naan and salad",
  "category": "Main Course",
  "price": 850,
  "stock": 20,
  "restaurant": "<restaurantId>"
}
```

| Status | Meaning |
|---|---|
| 201 | Product created |
| 400 | Validation error (missing name/price/restaurant) |
| 401 / 403 | Auth failures |

---

### PUT /api/products/:id
**Admin only.** Partial updates allowed.

| Status | Meaning |
|---|---|
| 200 | Updated |
| 400 | Validation error |
| 401 / 403 | Auth failures |
| 404 | Product doesn't exist |

---

### DELETE /api/products/:id
**Admin only.**

| Status | Meaning |
|---|---|
| 200 | Deleted |
| 401 / 403 | Auth failures |
| 404 | Product doesn't exist |

---

## Error Format

All errors follow the same shape:
```json
{ "message": "human-readable explanation" }
```

## Auth Header Format

```
Authorization: Bearer <token>
```
Missing or malformed headers return `401`. A well-formed but expired/tampered token also returns `401`. A well-formed, valid token belonging to a non-admin user hitting an admin-only route returns `403`.
