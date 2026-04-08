const { normalizeOrigin } = require("../../utils/normalizers");

const getTrustedOrigins = (req, allowedOrigins) => {
  const trustedOrigins = new Set(allowedOrigins);
  const host = req.get("host");

  if (host) {
    trustedOrigins.add(`${req.protocol}://${host}`.toLowerCase());
  }

  return trustedOrigins;
};

const isTrustedBrowserRequest = (req, allowedOrigins) => {
  const trustedOrigins = getTrustedOrigins(req, allowedOrigins);
  const origin = normalizeOrigin(req.get("origin"));
  const referer = normalizeOrigin(req.get("referer"));

  if (origin) {
    return trustedOrigins.has(origin);
  }

  if (referer) {
    return trustedOrigins.has(referer);
  }

  return true;
};

const createBrowserOriginGuard = ({ allowedOrigins }) => (req, res, next) => {
  if (isTrustedBrowserRequest(req, allowedOrigins)) {
    next();
    return;
  }

  res.status(403).json({
    success: false,
    message: "Request origin is not allowed",
  });
};

const createCorsOptions = ({ allowedOrigins }) => ({
  methods: ["POST", "GET", "OPTIONS"],
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    callback(null, allowedOrigins.includes(normalizeOrigin(origin)));
  },
});

module.exports = {
  createBrowserOriginGuard,
  createCorsOptions,
};
