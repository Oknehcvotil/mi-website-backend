const express = require("express");
const cors = require("cors");

const {
  createBrowserOriginGuard,
  createCorsOptions,
} = require("./middleware/browser-origin-guard");
const { createRateLimitMiddleware } = require("./middleware/rate-limit");
const {
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  normalizeText,
} = require("../utils/normalizers");

const createApp = ({ leadNotifier, serverConfig }) => {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", serverConfig.trustProxy);
  app.use(cors(createCorsOptions({ allowedOrigins: serverConfig.allowedOrigins })));
  app.use(express.json({ limit: "10kb" }));
  app.use(express.urlencoded({ extended: false, limit: "10kb" }));

  const browserOriginGuard = createBrowserOriginGuard({
    allowedOrigins: serverConfig.allowedOrigins,
  });
  const rateLimit = createRateLimitMiddleware(serverConfig.rateLimit);

  app.post("/api/contact", browserOriginGuard, rateLimit, async (req, res) => {
    try {
      const { email: rawEmail, name: rawName, phone: rawPhone, website } =
        req.body ?? {};

      if (normalizeText(website)) {
        return res.status(400).json({
          success: false,
          message: "Spam detected",
        });
      }

      const lead = {
        email: normalizeEmail(rawEmail),
        name: normalizeText(rawName),
        phone: normalizePhone(rawPhone),
      };

      if (!lead.name || !lead.phone || !lead.email) {
        return res.status(400).json({
          success: false,
          message: "Name, phone and email are required",
        });
      }

      if (!isValidEmail(lead.email)) {
        return res.status(400).json({
          success: false,
          message: "Email address is invalid",
        });
      }

      if (!isValidPhone(lead.phone)) {
        return res.status(400).json({
          success: false,
          message: "Phone number is invalid",
        });
      }

      await leadNotifier.sendLead(lead);

      return res.status(200).json({
        success: true,
        message: "Lead sent successfully to Telegram and email",
      });
    } catch (error) {
      console.error("Server error:", error);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  });

  app.get("/", (_, res) => {
    res.send("Telegram lead backend is running");
  });

  return app;
};

module.exports = {
  createApp,
};
