const path = require("path");

const {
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
  const allowedOrigins = [
    ...new Set(
      [...DEFAULT_DEV_ORIGINS, ...parseCommaSeparatedValues(env.ALLOWED_ORIGINS)]
        .map((origin) => normalizeOrigin(origin))
        .filter(Boolean),
    ),
  ];

  const config = {
    paths: {
      accessFilePath: path.join(__dirname, "..", "data", "telegram-access.json"),
      dataDirPath: path.join(__dirname, "..", "data"),
    },
    crm: {
      requestTimeoutMs: parseInteger(env.CRM_REQUEST_TIMEOUT_MS, 10000),
      webhookUrl: env.CRM_WEBHOOK_URL?.trim() || "",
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
  if (config.crm.webhookUrl) {
    try {
      new URL(config.crm.webhookUrl);
    } catch {
      throw new Error("CRM_WEBHOOK_URL must be a valid URL");
    }
  }

  if (!config.telegram.botToken) {
    throw new Error("Missing TELEGRAM_BOT_TOKEN in .env");
  }

  if (config.telegram.adminIds.length === 0) {
    throw new Error("Missing TELEGRAM_ADMIN_IDS in .env");
  }
};

module.exports = {
  loadConfig,
};
