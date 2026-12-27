# CodeAlpha Store: a full stack e-commerce web application

Built for the **CodeAlpha Full Stack Development internship, Task 1 (Simple E-commerce Store)**.

**Author:** YourboyGeoff

A complete online shop with customer accounts, a product catalogue, a shopping cart, checkout, order history and an admin dashboard. The frontend is plain HTML, CSS and JavaScript. The backend is a Node.js and Express REST API on top of a PostgreSQL database hosted on Supabase.

---

## Features

**Customers**
- Register and log in (passwords hashed with bcrypt, sessions with JWT)
- Browse products, view details, filter by category, search and sort, with pagination
- Shopping cart saved in the database: add, change quantity, remove, with stock checks
- Checkout with delivery details and form validation
- Order confirmation, order history and an order progress tracker

**Administrators**
- Dashboard: customers, products, orders, revenue, orders by status, low-stock list
- Product management: create, edit, hide/show and delete (products with past orders are hidden instead, so order history stays intact)
- Order management: view every order and move it through `pending → processing → shipped → delivered`, or cancel it (cancelling puts the stock back)

**Quality**
- Responsive design for desktop, tablet and phone
- Clear error messages, loading states and empty states
- Real database operations everywhere (no mock data)

> **Payment is simulated.** Orders are paid on delivery. No payment gateway is connected.

---

## Technology

| Part | Technology |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript |
| Backend | Node.js 20 or newer, Express 5 |
| Database | PostgreSQL on Supabase (accessed with the `pg` library) |
| Authentication | JWT (`jsonwebtoken`) and `bcrypt`, with role-based authorization |
| Validation and security | `express-validator`, `helmet`, `express-rate-limit`, `cors` |
| API testing | Postman collection and PowerShell helpers |

---

## Project structure

```
codealpha-ecommerce/
├── database/
│   ├── schema.sql              tables, relationships, indexes, row level security
│   └── seed.sql                sample categories and products (with pictures)
├── dev/
│   └── helpers.ps1             PowerShell helpers for testing the API
├── postman/
│   └── CodeAlpha-Store.postman_collection.json
├── public/                     the frontend, served by Express
│   ├── css/                    styles.css, pages.css, forms.css
│   ├── js/                     one script per page, plus shared helpers
│   ├── images/products/        product illustrations (SVG)
│   ├── admin/                  admin dashboard, products and orders pages
│   └── *.html                  shop, product, cart, checkout, orders, login, register
├── server/
│   ├── config/db.js            database connection pool
│   ├── controllers/            the logic for each feature
│   ├── middleware/             authentication, admin check, validation, errors
│   ├── routes/                 URL to controller mapping
│   ├── scripts/                makeAdmin.js and addProductImages.js
│   └── app.js                  server entry point
├── .env.example                template for your secrets
└── package.json
```

---

## Installation (local)

### 1. Requirements
- [Node.js](https://nodejs.org) 20 or newer
- [Git](https://git-scm.com)
- A free [Supabase](https://supabase.com) account

### 2. Get the code and install packages
```bash
git clone <your-repository-url>
cd codealpha-ecommerce
npm install
```

### 3. Create the database
1. In Supabase create a new project and save the **database password**.
2. Open **SQL Editor → New query**, paste the contents of `database/schema.sql` and click **Run**. This creates six tables.
3. In a new query, paste `database/seed.sql` and click **Run**. This adds 4 categories and 12 products.
4. Click **Connect** at the top of the project and copy the **Session pooler** connection string. Put your database password in place of `[YOUR-PASSWORD]`.

### 4. Configure your secrets
Copy `.env.example` to `.env` and fill it in:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://postgres.xxxx:YOUR-PASSWORD@aws-0-xx.pooler.supabase.com:5432/postgres
JWT_SECRET=a-long-random-string-of-at-least-32-characters
JWT_EXPIRES_IN=7d
```
Generate a strong `JWT_SECRET` with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
`.env` is listed in `.gitignore`. Never commit it and never share it.

### 5. Create the first administrator
Admins cannot be created through the website (so nobody can promote themselves). Register a normal account at `/register.html`, then promote it from your own computer:
```bash
node server/scripts/makeAdmin.js you@example.com
```

### 6. Start the app
```bash
npm run dev      # development: restarts automatically when you save a file
npm start        # normal start
```
Open <http://localhost:3000>. Check <http://localhost:3000/api/health>: it should say `"database":"connected"`.

> **Product pictures.** `seed.sql` already points every sample product at an illustration in `public/images/products/`. If you created products earlier without pictures, run `node server/scripts/addProductImages.js` (add `--force` to replace pictures that are already set).

---

## Pages

| Address | Who | What |
|---|---|---|
| `/` | everyone | shop: search, categories, sorting, pagination |
| `/product.html?id=1` | everyone | product details |
| `/register.html`, `/login.html` | visitors | create an account, log in |
| `/cart.html` | customers | cart |
| `/checkout.html` | customers | delivery details and placing the order |
| `/orders.html`, `/order.html?id=1` | customers | order history and order details |
| `/admin/index.html` | admins | dashboard |
| `/admin/products.html` | admins | manage products |
| `/admin/orders.html` | admins | manage orders |

---

## API overview

All responses are JSON. Protected routes need the header `Authorization: Bearer <token>`.

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | public | server and database check |
| POST | `/api/auth/register` | public | create an account |
| POST | `/api/auth/login` | public | log in, receive a token |
| GET | `/api/auth/me` | customer | current user |
| GET | `/api/categories` | public | categories with product counts |
| GET | `/api/products` | public | list: `search`, `category`, `sort`, `page`, `limit` |
| GET | `/api/products/:id` | public | one product |
| GET | `/api/cart` | customer | view the cart |
| POST | `/api/cart/items` | customer | add a product |
| PATCH | `/api/cart/items/:productId` | customer | change a quantity |
| DELETE | `/api/cart/items/:productId` | customer | remove a product |
| DELETE | `/api/cart` | customer | empty the cart |
| POST | `/api/orders` | customer | checkout (database transaction) |
| GET | `/api/orders`, `/api/orders/:id` | customer | own order history |
| GET | `/api/admin/stats` | admin | dashboard numbers |
| GET, POST | `/api/admin/products` | admin | list (including hidden), create |
| GET, PATCH, DELETE | `/api/admin/products/:id` | admin | read, edit, delete or archive |
| GET | `/api/admin/orders`, `/api/admin/orders/:id` | admin | all orders |
| PATCH | `/api/admin/orders/:id/status` | admin | change the order status |

### Database
`users`, `categories`, `products`, `cart_items`, `orders`, `order_items`. Order items copy the product name and price at purchase time, so later price changes never alter old orders.

---

## Testing

### Postman
1. Import `postman/CodeAlpha-Store.postman_collection.json` (**Import** button).
2. Open the collection's **Variables** tab. Set the **Current value** of `customerPassword` and `adminPassword` (and the emails if yours differ).
3. Start the server, then run the folders from top to bottom with the **Runner**. The two login requests in the `1 Auth` folder save the tokens the other folders use. Every request has tests for its expected status code (45 requests).

### PowerShell (Windows)
```powershell
. .\dev\helpers.ps1
$adminToken = Get-ApiToken admin@example.com YourAdminPassword
Call-Api -Method GET -Path /api/admin/stats -Token $adminToken
```

### Manual checklist
- Register, log in, log out; wrong password shows an error
- Search, filter by category, sort, open a product, add it to the cart (header badge updates)
- Change quantities in the cart; over-stock quantities are refused
- Check out with missing fields (errors under each box), then with valid details (order page appears, stock drops, cart empties)
- Admin: create, edit, hide and delete a product; move an order through its statuses; cancel an order and see the stock return
- A customer opening an admin page sees "Admin access required"; another customer's order address returns "Order not found"

---

## Security measures

- Passwords hashed with bcrypt (cost 12); the hash never leaves the server
- JWT login tokens that expire; the user's role is read from the database on every request
- Role-based authorization: admin routes reject customers with `403`
- Every database query is parameterized (no SQL injection); sort options come from a fixed list
- Input validated on the server with `express-validator` (and in the browser for quick feedback)
- Login and register are rate limited; request bodies are limited to 10 KB
- `helmet` security headers including a Content Security Policy
- The pages never insert data with `innerHTML`, which blocks cross-site scripting
- Checkout and order cancellation use database transactions with row locks, so stock can never go negative
- Customers can only read their own orders and cart; the role cannot be chosen at registration
- Secrets live in `.env`, which is excluded from Git

---

## Deployment (Render and Supabase)

The database is already online (Supabase), so only the Node server needs hosting. This works on any Node host; the steps below use [Render](https://render.com).

1. Push the project to GitHub (make sure `.env` is **not** included):
   ```bash
   git branch -M main
   git remote add origin https://github.com/<you>/<repository>.git
   git push -u origin main
   ```
2. On Render choose **New → Web Service**, connect the repository and set:
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
3. Add these **environment variables**:

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | your Supabase **Session pooler** string |
   | `JWT_SECRET` | a new random string of 32+ characters (not the one used locally) |
   | `JWT_EXPIRES_IN` | `7d` |

   Render sets `PORT` by itself.
4. Deploy, then open `https://<your-service>.onrender.com/api/health`. It should report `"database":"connected"`.
5. The admin account lives in the same Supabase database, so run `makeAdmin.js` from your own computer if you need another one.

Notes: free Render services go to sleep when idle, so the first request after a pause is slow. Use a strong, private admin password on the live site.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Could not start the server on port 3000: EADDRINUSE` | another copy is running: close the other terminal, or change `PORT` in `.env` |
| `/api/health` says `not connected` | check `DATABASE_URL` and the password; use the **Session pooler** string; special characters in the password must be URL-encoded |
| Pages look unchanged after an update | hard refresh with **Ctrl + F5** |
| `Invalid or expired token` | log in again (tokens last 7 days and stop working if `JWT_SECRET` changes) |
| Product pictures missing | run `node server/scripts/addProductImages.js` |

---

## Known limitations and ideas for the future

- Payment is simulated (pay on delivery); a gateway such as M-Pesa or Stripe could be added
- No email notifications, password reset or refresh tokens yet
- The login token is stored in `localStorage` (protected by the no-`innerHTML` rule and the Content Security Policy); `HttpOnly` cookies would be stronger
- Product pictures are illustrations; real photos can be added through the product's picture address field

---

Developed by **YourboyGeoff** for the CodeAlpha Full Stack Development internship.
