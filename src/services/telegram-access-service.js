const { normalizeTelegramId, normalizeText } = require("../utils/normalizers");

const createTelegramAccessService = ({
  accessStore,
  adminIds,
  telegramClient,
}) => {
  const adminIdSet = new Set(adminIds.map(String));

  const isAdmin = (userId) => adminIdSet.has(String(userId));
  const isAuthorizedUser = (userId) =>
    isAdmin(userId) || accessStore.hasUser(userId);

  const getDisplayName = (user) => {
    const parts = [user?.firstName, user?.lastName].filter(Boolean);
    return parts.join(" ") || (user?.username ? `@${user.username}` : null);
  };

  const formatUserLine = (userId) => {
    const user =
      accessStore.getAuthorizedUser(userId) || accessStore.getKnownUser(userId) || {};
    const parts = [String(userId)];

    if (user.username) {
      parts.push(`@${user.username}`);
    }

    const displayName = getDisplayName(user);

    if (displayName && !parts.includes(displayName)) {
      parts.push(displayName);
    }

    return `- ${parts.join(" | ")}`;
  };

  const getAuthorizedRecipientIds = () =>
    [...new Set([...adminIds, ...accessStore.listAuthorizedUserIds()])];

  const buildAdminHelpMessage = () =>
    [
      "You are admin of this bot.",
      "",
      "Commands:",
      "/start - show status",
      "/help - show commands",
      "/myid - show your Telegram ID",
      "/users - list authorized users",
      "/admins - list admins",
      "/adduser <telegram_id> - grant access",
      "/removeuser <telegram_id> - revoke access",
    ].join("\n");

  const buildUserHelpMessage = () =>
    [
      "You have access to this bot.",
      "",
      "Commands:",
      "/start - show status",
      "/help - show commands",
      "/myid - show your Telegram ID",
    ].join("\n");

  const buildUnauthorizedMessage = (userId) =>
    [
      "Access denied.",
      `Your Telegram ID: ${userId}`,
      "Send this ID to an admin so they can add you.",
    ].join("\n");

  const buildUsersListMessage = () => {
    const regularUsers = accessStore
      .listAuthorizedUserIds()
      .filter((userId) => !isAdmin(userId));

    return [
      "Admins:",
      ...adminIds.map((userId) => formatUserLine(userId)),
      "",
      "Authorized users:",
      ...(regularUsers.length > 0
        ? regularUsers.map((userId) => formatUserLine(userId))
        : ["- none"]),
    ].join("\n");
  };

  const buildAdminsListMessage = () =>
    ["Admins:", ...adminIds.map((userId) => formatUserLine(userId))].join("\n");

  const extractCommand = (text) => {
    const normalizedMessage = normalizeText(text);

    if (!normalizedMessage.startsWith("/")) {
      return null;
    }

    const [rawCommand, ...args] = normalizedMessage.split(" ");

    return {
      args,
      command: rawCommand.split("@")[0].toLowerCase(),
    };
  };

  const addAuthorizedUser = async (adminId, rawUserId) => {
    const userId = normalizeTelegramId(rawUserId);

    if (!userId) {
      return "Usage: /adduser <telegram_id>";
    }

    if (isAdmin(userId)) {
      return `User ${userId} is already admin.`;
    }

    await accessStore.addUser(userId, adminId);

    try {
      await telegramClient.sendText(
        userId,
        "Access granted. You can now receive leads and use /help.",
      );
    } catch (error) {
      console.error(`Failed to notify user ${userId}:`, error.message);
    }

    return `User ${userId} has been added.`;
  };

  const removeAuthorizedUser = async (rawUserId) => {
    const userId = normalizeTelegramId(rawUserId);

    if (!userId) {
      return "Usage: /removeuser <telegram_id>";
    }

    if (isAdmin(userId)) {
      return `User ${userId} is admin and cannot be removed from admin access in the bot.`;
    }

    if (!accessStore.hasUser(userId)) {
      return `User ${userId} is not in the authorized users list.`;
    }

    await accessStore.removeUser(userId);

    try {
      await telegramClient.sendText(
        userId,
        "Your access to this bot has been removed by admin.",
      );
    } catch (error) {
      console.error(`Failed to notify removed user ${userId}:`, error.message);
    }

    return `User ${userId} has been removed.`;
  };

  const sendAuthorizedHelp = async (chatId, userId) => {
    await telegramClient.sendText(
      chatId,
      isAdmin(userId) ? buildAdminHelpMessage() : buildUserHelpMessage(),
    );
  };

  const handleAuthorizedCommand = async (message, parsedCommand) => {
    const userId = normalizeTelegramId(message.from?.id);
    const chatId = normalizeTelegramId(message.chat?.id);
    const adminUser = isAdmin(userId);

    if (!chatId || !userId) {
      return;
    }

    if (!parsedCommand) {
      await sendAuthorizedHelp(chatId, userId);
      return;
    }

    switch (parsedCommand.command) {
      case "/start":
      case "/help":
        await sendAuthorizedHelp(chatId, userId);
        return;
      case "/myid":
        await telegramClient.sendText(chatId, `Your Telegram ID: ${userId}`);
        return;
      case "/users":
        await telegramClient.sendText(
          chatId,
          adminUser ? buildUsersListMessage() : "Only admins can view the users list.",
        );
        return;
      case "/admins":
        await telegramClient.sendText(
          chatId,
          adminUser ? buildAdminsListMessage() : "Only admins can view the admins list.",
        );
        return;
      case "/adduser":
        await telegramClient.sendText(
          chatId,
          adminUser
            ? await addAuthorizedUser(userId, parsedCommand.args[0])
            : "Only admins can add users.",
        );
        return;
      case "/removeuser":
        await telegramClient.sendText(
          chatId,
          adminUser
            ? await removeAuthorizedUser(parsedCommand.args[0])
            : "Only admins can remove users.",
        );
        return;
      default:
        await sendAuthorizedHelp(chatId, userId);
    }
  };

  const handleUnauthorizedUser = async (message, parsedCommand) => {
    const userId = normalizeTelegramId(message.from?.id);
    const chatId = normalizeTelegramId(message.chat?.id);

    if (!chatId || !userId) {
      return;
    }

    if (parsedCommand?.command === "/myid") {
      await telegramClient.sendText(chatId, `Your Telegram ID: ${userId}`);
      return;
    }

    await telegramClient.sendText(chatId, buildUnauthorizedMessage(userId));
  };

  const handleUpdate = async (update) => {
    const message = update?.message;

    if (!message?.from || !message?.chat) {
      return;
    }

    await accessStore.rememberUser(message.from);

    const parsedCommand = extractCommand(message.text || "");
    const userId = normalizeTelegramId(message.from.id);

    if (!userId) {
      return;
    }

    if (!isAuthorizedUser(userId)) {
      await handleUnauthorizedUser(message, parsedCommand);
      return;
    }

    await handleAuthorizedCommand(message, parsedCommand);
  };

  const startPolling = async () => {
    await telegramClient.startPolling(handleUpdate);
  };

  return {
    getAuthorizedRecipientIds,
    startPolling,
  };
};

module.exports = {
  createTelegramAccessService,
};
