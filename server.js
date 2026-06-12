require("dotenv").config();

const { loadConfig } = require("./src/config");
const { createApp } = require("./src/http/create-app");
const { createCrmWebhookClient } = require("./src/services/crm-webhook-client");
const { createLeadNotifier } = require("./src/services/lead-notifier");
const {
  createTelegramAccessService,
} = require("./src/services/telegram-access-service");
const { createTelegramClient } = require("./src/services/telegram-client");
const { createAccessStore } = require("./src/store/access-store");

const startApplication = async () => {
  const config = loadConfig();
  const accessStore = createAccessStore(config.paths);
  await accessStore.initialize();

  const crmWebhookClient = config.crm.webhookUrl
    ? createCrmWebhookClient(config.crm)
    : null;
  const telegramClient = createTelegramClient(config.telegram);
  const telegramAccessService = createTelegramAccessService({
    accessStore,
    adminIds: config.telegram.adminIds,
    telegramClient,
  });
  const leadNotifier = createLeadNotifier({
    crmWebhookClient,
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
  console.log(`CRM webhook: ${crmWebhookClient ? "enabled" : "disabled"}`);
  void telegramAccessService.startPolling();
};

startApplication().catch((error) => {
  console.error("Failed to start application:", error);
  process.exit(1);
});
