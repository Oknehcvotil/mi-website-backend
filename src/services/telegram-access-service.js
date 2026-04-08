const { normalizeTelegramId, normalizeText } = require("../utils/normalizers");
const {
  buildAccessGrantedMessage,
  buildAccessRemovedMessage,
  buildAddUserUsageMessage,
  buildAdminHelpMessage,
  buildAdminProtectedMessage,
  buildAdminsListMessage: buildAdminsListText,
  buildAlreadyAdminMessage,
  buildMyIdMessage,
  buildOnlyAdminsCanAddUsersMessage,
  buildOnlyAdminsCanRemoveUsersMessage,
  buildOnlyAdminsCanViewAdminsMessage,
  buildOnlyAdminsCanViewUsersMessage,
  buildRemoveUserUsageMessage,
  buildUnauthorizedMessage,
  buildUserAddedMessage,
  buildUserHelpMessage,
  buildUserNotAuthorizedMessage,
  buildUserRemovedMessage,
  buildUsersListMessage: buildUsersListText,
} = require("./telegram-texts");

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

  const buildUsersListMessage = () => {
    const regularUsers = accessStore
      .listAuthorizedUserIds()
      .filter((userId) => !isAdmin(userId));

    return buildUsersListMessageText({
      adminIds,
      authorizedUserIds: regularUsers,
      formatUserLine,
    });
  };

  const buildAdminsListMessageText = () =>
    buildAdminsListText({
      adminIds,
      formatUserLine,
    });

  const buildUsersListMessageText = ({ adminIds, authorizedUserIds, formatUserLine }) =>
    buildUsersListText({
      adminIds,
      authorizedUserIds,
      formatUserLine,
    });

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
      return buildAddUserUsageMessage();
    }

    if (isAdmin(userId)) {
      return buildAlreadyAdminMessage(userId);
    }

    await accessStore.addUser(userId, adminId);

    try {
      await telegramClient.sendText(
        userId,
        buildAccessGrantedMessage(),
      );
    } catch (error) {
      console.error(`Failed to notify user ${userId}:`, error.message);
    }

    return buildUserAddedMessage(userId);
  };

  const removeAuthorizedUser = async (rawUserId) => {
    const userId = normalizeTelegramId(rawUserId);

    if (!userId) {
      return buildRemoveUserUsageMessage();
    }

    if (isAdmin(userId)) {
      return buildAdminProtectedMessage(userId);
    }

    if (!accessStore.hasUser(userId)) {
      return buildUserNotAuthorizedMessage(userId);
    }

    await accessStore.removeUser(userId);

    try {
      await telegramClient.sendText(
        userId,
        buildAccessRemovedMessage(),
      );
    } catch (error) {
      console.error(`Failed to notify removed user ${userId}:`, error.message);
    }

    return buildUserRemovedMessage(userId);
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
        await telegramClient.sendText(chatId, buildMyIdMessage(userId));
        return;
      case "/users":
        await telegramClient.sendText(
          chatId,
          adminUser
            ? buildUsersListMessage()
            : buildOnlyAdminsCanViewUsersMessage(),
        );
        return;
      case "/admins":
        await telegramClient.sendText(
          chatId,
          adminUser
            ? buildAdminsListMessageText()
            : buildOnlyAdminsCanViewAdminsMessage(),
        );
        return;
      case "/adduser":
        await telegramClient.sendText(
          chatId,
          adminUser
            ? await addAuthorizedUser(userId, parsedCommand.args[0])
            : buildOnlyAdminsCanAddUsersMessage(),
        );
        return;
      case "/removeuser":
        await telegramClient.sendText(
          chatId,
          adminUser
            ? await removeAuthorizedUser(parsedCommand.args[0])
            : buildOnlyAdminsCanRemoveUsersMessage(),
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
      await telegramClient.sendText(chatId, buildMyIdMessage(userId));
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
