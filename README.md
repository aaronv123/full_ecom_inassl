# Shopbyte

Shopbyte is a React/Vite storefront and Express/MongoDB API.

## Run locally

1. Install dependencies with `npm run install:all`.
2. Set `MONGO_URL` in `backend/.env` and make sure MongoDB is running.
3. Configure the SMTP values in `backend/.env` to enable password reset emails. See `backend/.env.example`; `SMTP_FROM` can be set to the sender address approved by your provider.
4. Run both apps with `npm run dev`.

The frontend is served at `http://localhost:5173` and the API at `http://localhost:3000`. Password reset links use `FRONTEND_URL` and expire after 30 minutes. SMTP credentials should only be stored in the local backend environment, never in frontend variables.

The Terms and Privacy pages currently contain starter copy and must be reviewed and replaced before public launch.
