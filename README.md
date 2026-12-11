# Shopbyte

Shopbyte is a React/Vite storefront and Express/MongoDB API.

## Run locally

1. Install dependencies with `npm run install:all`.
2. Set `MONGO_URL` in `backend/.env` and make sure MongoDB is running.
3. Configure the SMTP values in `backend/.env` to enable password reset emails. See `backend/.env.example`; `SMTP_FROM` can be set to the sender address approved by your provider.
4. Run both apps with `npm run dev`.

The frontend is served at `http://localhost:5173` and the API at `http://localhost:3000`. Password reset links use `FRONTEND_URL` and expire after 30 minutes. SMTP credentials should only be stored in the local backend environment, never in frontend variables.

Saved product and order amounts are in USD. The interface defaults to Philippine pesos and includes a USD/PHP display switch and converter using a fixed rate of ₱64.07 per USD; update `USD_TO_PHP_RATE` in [`currency.js`](./frontend/src/utils/currency.js) to change it. Product prices entered in Inventory use the selected display currency and are converted back to USD for storage. The built-in sample catalog already uses PHP.

The Terms and Privacy pages currently contain starter copy and must be reviewed and replaced before public launch.
