# Smart Finance Tracker (MERN)

A MERN-stack personal finance tracker for recording income and expenses and reviewing monthly financial health, risk indicators, cash-flow forecasts, goal progress and an annual report.

## Main functions

- Registration, login and JWT-protected user data
- Financial profile: expected income, savings, debt, monthly debt payment and goal
- Add and delete income/expense transactions
- Custom category entry when **Other** is selected
- Month selector: KPI cards, risk assessment, category breakdown, recommendations and transaction list update for the chosen month
- Income-versus-expense chart showing all 12 months of the selected year, including zero-activity months
- Six-month balance estimate based on recent recorded monthly averages
- Annual report at the bottom with monthly rows and annual totals

## Prerequisites

- Node.js 18 or newer
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- MongoDB Compass (optional, for viewing database records)

## Configure the backend

In `server`, copy `.env.example` to `.env` and set:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smart-finance
JWT_SECRET=replace_with_a_long_random_secret
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Do not commit `.env` to source control.

## Run locally

Open two terminals from the project root.

Terminal 1 — backend:

```bash
cd server
npm install
npm run dev
```

Terminal 2 — frontend:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` and register a test account. The Vite development server proxies `/api` requests to `http://localhost:5000`.

## API endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/profile`
- `GET /api/transactions`
- `POST /api/transactions`
- `PUT /api/transactions/:id`
- `DELETE /api/transactions/:id`
- `GET /api/insights?month=YYYY-MM`

## Financial calculation notes

The dashboard's income, expenses, net cash flow and savings rate are calculated from transactions in the selected month. The annual report totals recorded transactions for the selected year. The six-month forecast is an estimate based on recent recorded monthly averages, not a guaranteed future balance or investment recommendation.
