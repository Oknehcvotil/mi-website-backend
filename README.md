# MI AGENCY Website Backend

Express backend for the MI AGENCY website contact form.

This service accepts lead submissions from the frontend, validates the payload, applies basic spam protection, and forwards each lead to authorized recipients in Telegram and to a CRM webhook.

## Features

- `POST /api/contact` endpoint for website leads
- Telegram lead delivery
- CRM webhook delivery
- Admin-managed Telegram access control
- Reply keyboard for admins and authorized users
- Telegram command menu via `setMyCommands`
- Origin allowlist with CORS protection
- Request rate limiting
- Honeypot field support for simple anti-spam protection

## Tech Stack

- Node.js
- Express
- Telegram Bot API
- dotenv
- cors

## Project Structure

```text
.
|-- server.js
|-- src
|   |-- config.js
|   |-- http
|   |   |-- create-app.js
|   |   `-- middleware
|   |       |-- browser-origin-guard.js
|   |       `-- rate-limit.js
|   |-- services
|   |   |-- lead-notifier.js
|   |   |-- telegram-access-service.js
|   |   |-- telegram-client.js
|   |   `-- telegram-texts.js
|   |-- store
|   |   `-- access-store.js
|   `-- utils
|       `-- normalizers.js
`-- data
    `-- telegram-access.json
```

## Requirements

- Node.js 20 or newer
- A Telegram bot token from BotFather
- At least one Telegram admin ID

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```env
PORT=3001
CRM_WEBHOOK_URL=
CRM_REQUEST_TIMEOUT_MS=10000
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_ADMIN_IDS=123456789,987654321
ALLOWED_ORIGINS=http://localhost:5173,https://your-frontend-domain.com
RATE_LIMIT_MAX=5
RATE_LIMIT_WINDOW_MS=600000
TRUST_PROXY=false
```

### Variable Reference

- `PORT`: HTTP port used by the backend.
- `CRM_WEBHOOK_URL`: Optional CRM webhook URL for JSON lead delivery.
- `CRM_REQUEST_TIMEOUT_MS`: Timeout for CRM webhook delivery in milliseconds.
- `TELEGRAM_BOT_TOKEN`: Telegram bot token created in BotFather.
- `TELEGRAM_ADMIN_IDS`: Comma-separated list of Telegram user IDs with admin permissions.
- `ALLOWED_ORIGINS`: Comma-separated list of allowed frontend origins for CORS.
- `RATE_LIMIT_MAX`: Maximum number of requests allowed per rate-limit window.
- `RATE_LIMIT_WINDOW_MS`: Rate-limit window length in milliseconds.
- `TRUST_PROXY`: Set to `true` when the app runs behind a reverse proxy.

## Telegram Setup

### 1. Create the bot

Create a bot with BotFather and put the token into `TELEGRAM_BOT_TOKEN`.

### 2. Get your admin Telegram ID

1. Start a chat with the bot.
2. Send `/myid`.
3. Copy your numeric Telegram ID.
4. Add that ID to `TELEGRAM_ADMIN_IDS`.

Example:

```env
TELEGRAM_ADMIN_IDS=123456789
```

### 3. Open the bot as every recipient

Telegram does not allow bots to message users who have never started the bot. Every admin or authorized user must open the bot and press `Start` at least once.

## Installation

Install dependencies:

```bash
npm install
```

## Run the Server

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

By default, the backend runs at `http://localhost:3001`.

## Frontend Integration

The backend expects a `POST` request to `/api/contact` with JSON like this:

```json
{
  "name": "Ivan",
  "phone": "+380991112233",
  "email": "email@example.com",
  "website": ""
}
```

### Payload Notes

- `name`, `phone`, and `email` are required.
- `phone` is normalized and validated on the backend.
- `email` must be a valid email address.
- `website` is a honeypot field and should stay empty.

### Success Response

```json
{
  "success": true,
  "message": "Lead sent successfully"
}
```

### Validation Errors

The API returns `400` for invalid input or spam detection and `500` for unexpected delivery failures.

## Telegram Bot UX

### Admin actions

- View the admins list
- View the authorized users list
- Add a user by Telegram ID
- Remove a user by Telegram ID
- Cancel the current action
- View personal Telegram ID

### Authorized user actions

- Receive website leads
- View help
- View personal Telegram ID

### Unauthorized user flow

Unauthorized users can still use `/myid` and send their Telegram ID to an admin for approval.

## Stored Data

The bot stores known users and authorized users in:

`data/telegram-access.json`

This file is created automatically on first startup.

## API Overview

### `POST /api/contact`

Accepts a lead from the website and forwards it to Telegram recipients and the configured CRM webhook.

Possible responses:

- `200` on successful delivery
- `400` on invalid input or spam detection
- `500` on server-side delivery errors

### `GET /`

Returns a simple health message:

```text
  Lead backend is running
```

## Troubleshooting

### Telegram messages are not being delivered

Check the following:

- `TELEGRAM_BOT_TOKEN` is valid
- `TELEGRAM_ADMIN_IDS` contains real numeric Telegram IDs
- The intended recipients opened the bot and pressed `Start`
- The backend terminal does not show Telegram API errors

### Browser shows a CORS error

Add your frontend URL to `ALLOWED_ORIGINS`.

Example for local Vite development:

```env
ALLOWED_ORIGINS=http://localhost:5173
```

### Form returns `500 Internal server error`

Check the backend terminal first. The server logs the original error before returning a generic `500` response to the frontend.

## Scripts

- `npm start` - run the backend
- `npm run dev` - run the backend in watch mode
- `npm test` - syntax check using `node --check server.js`

## Suggested Next Improvements

- Add automated tests for Telegram access flows
- Add structured logging
- Replace long polling with Telegram webhooks in production
- Add audit history for admin actions
