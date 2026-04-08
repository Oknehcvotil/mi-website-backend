require("dotenv").config();

const { loadConfig } = require("./src/config");
const { createApp } = require("./src/http/create-app");
const { createLeadNotifier } = require("./src/services/lead-notifier");
const { createEmailService } = require("./src/services/email-service");
const {
  createTelegramAccessService,
} = require("./src/services/telegram-access-service");
const { createTelegramClient } = require("./src/services/telegram-client");
const { createAccessStore } = require("./src/store/access-store");

const startApplication = async () => {
  const config = loadConfig();
  const accessStore = createAccessStore(config.paths);
  await accessStore.initialize();

  const telegramClient = createTelegramClient(config.telegram);
  const emailService = createEmailService(config.email);
  const telegramAccessService = createTelegramAccessService({
    accessStore,
    adminIds: config.telegram.adminIds,
    telegramClient,
  });
  const leadNotifier = createLeadNotifier({
    emailService,
    telegramAccessService,
    telegramClient,
  });
  const app = createApp({
    leadNotifier,
    serverConfig: config.server,
  });

  app.listen(config.server.port, () => {
    console.log(`Server started on port ${config.server.port}`);
  });

  console.log(`Telegram admins: ${config.telegram.adminIds.join(", ")}`);
  void telegramAccessService.startPolling();
};

startApplication().catch((error) => {
  console.error("Failed to start application:", error);
  process.exit(1);
});
