const path = require("path");

const {
  normalizeEmail,
  normalizeOrigin,
  normalizeTelegramId,
  parseCommaSeparatedValues,
} = require("./utils/normalizers");

const DEFAULT_DEV_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const parseInteger = (value, fallback) => {
  const parsedValue = Number.parseInt(value, 10);
  return Number.isFinite(parsedValue) ? parsedValue : fallback;
};

const loadConfig = (env = process.env) => {
  const adminIds = [
    ...new Set(
      parseCommaSeparatedValues(env.TELEGRAM_ADMIN_IDS)
        .map(normalizeTelegramId)
        .filter(Boolean),
    ),
  ];
  const leadRecipients = [
    ...new Set(
      parseCommaSeparatedValues(env.LEAD_RECIPIENTS).map(normalizeEmail),
    ),
  ];
  const allowedOrigins = [
    ...new Set(
      [...DEFAULT_DEV_ORIGINS, ...parseCommaSeparatedValues(env.ALLOWED_ORIGINS)]
        .map((origin) => normalizeOrigin(origin))
        .filter(Boolean),
    ),
  ];

  const config = {
    email: {
      from: env.MAIL_FROM,
      leadRecipients,
      leadRecipientsHeader: leadRecipients.join(", "),
      smtp: {
        host: env.SMTP_HOST,
        pass: env.SMTP_PASS,
        port: parseInteger(env.SMTP_PORT, 587),
        secure:
          env.SMTP_SECURE === "true" ||
          parseInteger(env.SMTP_PORT, 587) === 465,
        user: env.SMTP_USER,
      },
    },
    paths: {
      accessFilePath: path.join(__dirname, "..", "data", "telegram-access.json"),
      dataDirPath: path.join(__dirname, "..", "data"),
    },
    server: {
      allowedOrigins,
      port: parseInteger(env.PORT, 3001),
      rateLimit: {
        max: parseInteger(env.RATE_LIMIT_MAX, 5),
        windowMs: parseInteger(env.RATE_LIMIT_WINDOW_MS, 10 * 60 * 1000),
      },
      trustProxy: env.TRUST_PROXY === "true",
    },
    telegram: {
      adminIds,
      apiBaseUrl: env.TELEGRAM_API_BASE_URL?.trim() || "https://api.telegram.org",
      botToken: env.TELEGRAM_BOT_TOKEN,
      pollRetryMs: 5000,
      pollTimeoutSeconds: 30,
      requestTimeoutMs: 10000,
    },
  };

  validateConfig(config);

  return config;
};

const validateConfig = (config) => {
  if (!config.telegram.botToken) {
    throw new Error("Missing TELEGRAM_BOT_TOKEN in .env");
  }

  if (config.telegram.adminIds.length === 0) {
    throw new Error("Missing TELEGRAM_ADMIN_IDS in .env");
  }

  if (
    !config.email.smtp.host ||
    !config.email.smtp.user ||
    !config.email.smtp.pass ||
    !config.email.from ||
    config.email.leadRecipients.length === 0
  ) {
    throw new Error(
      "Missing SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM or LEAD_RECIPIENTS in .env",
    );
  }
};

module.exports = {
  loadConfig,
};
