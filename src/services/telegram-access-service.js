const { normalizeTelegramId, normalizeText } = require("../utils/normalizers");
const {
  buildAccessGrantedMessage,
  buildAccessRemovedMessage,
  buildAddUserPromptMessage,
  buildAddUserUsageMessage,
  buildAdminHelpMessage,
  buildAdminProtectedMessage,
  buildAdminStartMessage,
  buildAdminsListMessage: buildAdminsListText,
  buildAlreadyAdminMessage,
  buildCancelActionMessage,
  buildInvalidTelegramIdMessage,
  buildMyIdMessage,
  buildOnlyAdminsCanAddUsersMessage,
  buildOnlyAdminsCanRemoveUsersMessage,
  buildOnlyAdminsCanViewAdminsMessage,
  buildOnlyAdminsCanViewUsersMessage,
  buildRemoveUserPromptMessage,
  buildRemoveUserUsageMessage,
  buildUnauthorizedMessage,
  buildUserAddedMessage,
  buildUserHelpMessage,
  buildUserNotAuthorizedMessage,
  buildUserRemovedMessage,
  buildUsersListMessage: buildUsersListText,
  buildUserStartMessage,
} = require("./telegram-texts");

const BUTTONS = {
  addUser: "➕ Add user",
  admins: "🛡 Admins",
  cancel: "✖ Cancel",
  help: "ℹ Help",
  myId: "🆔 My ID",
  removeUser: "➖ Remove user",
  users: "👥 Users",
};

const DEFAULT_COMMANDS = [
  { command: "start", description: "Open the bot menu" },
  { command: "help", description: "Show help and actions" },
  { command: "myid", description: "Show your Telegram ID" },
];

const ADMIN_COMMANDS = [
  ...DEFAULT_COMMANDS,
  { command: "users", description: "List authorized users" },
  { command: "admins", description: "List bot admins" },
  { command: "adduser", description: "Grant access by Telegram ID" },
  { command: "removeuser", description: "Revoke access by Telegram ID" },
  { command: "cancel", description: "Cancel current action" },
];

const createTelegramAccessService = ({
  accessStore,
  adminIds,
  telegramClient,
}) => {
  const adminIdSet = new Set(adminIds.map(String));
  const pendingAdminActions = new Map();

  const isAdmin = (userId) => adminIdSet.has(String(userId));
  const isAuthorizedUser = (userId) =>
    isAdmin(userId) || accessStore.hasUser(userId);
  const getPendingAdminAction = (userId) =>
    pendingAdminActions.get(String(userId)) || null;
  const setPendingAdminAction = (userId, action) =>
    pendingAdminActions.set(String(userId), action);
  const clearPendingAdminAction = (userId) =>
    pendingAdminActions.delete(String(userId));

  const createReplyKeyboard = (rows) => ({
    keyboard: rows.map((row) => row.map((text) => ({ text }))),
    resize_keyboard: true,
  });

  const buildAuthorizedKeyboard = (userId) => {
    const rows = isAdmin(userId)
      ? [
          [BUTTONS.users, BUTTONS.admins],
          [BUTTONS.addUser, BUTTONS.removeUser],
          [BUTTONS.myId, BUTTONS.help],
        ]
      : [[BUTTONS.myId, BUTTONS.help]];

    if (getPendingAdminAction(userId)) {
      rows.push([BUTTONS.cancel]);
    }

    return createReplyKeyboard(rows);
  };

  const buildUnauthorizedKeyboard = () =>
    createReplyKeyboard([[BUTTONS.myId], [BUTTONS.help]]);

  const sendAuthorizedText = async (chatId, userId, text) => {
    await telegramClient.sendText(chatId, text, {
      replyMarkup: buildAuthorizedKeyboard(userId),
    });
  };

  const sendUnauthorizedText = async (chatId, text) => {
    await telegramClient.sendText(chatId, text, {
      replyMarkup: buildUnauthorizedKeyboard(),
    });
  };

  const registerBotCommands = async () => {
    await telegramClient.setCommands(DEFAULT_COMMANDS, {
      type: "all_private_chats",
    });

    const results = await Promise.allSettled(
      adminIds.map(async (adminId) => {
        await telegramClient.setCommands(ADMIN_COMMANDS, {
          chat_id: Number(adminId),
          type: "chat",
        });

        return adminId;
      }),
    );

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        console.warn(
          `Skipping admin command menu for ${adminIds[index]}: ${result.reason?.message || result.reason}`,
        );
      }
    });
  };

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

    return `• ${parts.join(" | ")}`;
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

  const extractKeyboardCommand = (text) => {
    switch (normalizeText(text)) {
      case BUTTONS.help:
        return { args: [], command: "/help" };
      case BUTTONS.myId:
        return { args: [], command: "/myid" };
      case BUTTONS.users:
        return { args: [], command: "/users" };
      case BUTTONS.admins:
        return { args: [], command: "/admins" };
      case BUTTONS.addUser:
        return { args: [], command: "/adduser_prompt" };
      case BUTTONS.removeUser:
        return { args: [], command: "/removeuser_prompt" };
      case BUTTONS.cancel:
        return { args: [], command: "/cancel" };
      default:
        return null;
    }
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
        {
          replyMarkup: buildAuthorizedKeyboard(userId),
        },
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
        {
          replyMarkup: buildUnauthorizedKeyboard(),
        },
      );
    } catch (error) {
      console.error(`Failed to notify removed user ${userId}:`, error.message);
    }

    return buildUserRemovedMessage(userId);
  };

  const sendAuthorizedHelp = async (chatId, userId) => {
    await sendAuthorizedText(
      chatId,
      userId,
      isAdmin(userId) ? buildAdminHelpMessage() : buildUserHelpMessage(),
    );
  };

  const sendAuthorizedStart = async (chatId, userId) => {
    await sendAuthorizedText(
      chatId,
      userId,
      isAdmin(userId) ? buildAdminStartMessage() : buildUserStartMessage(),
    );
  };

  const handlePendingAdminAction = async (chatId, userId, text) => {
    const pendingAction = getPendingAdminAction(userId);

    if (!pendingAction) {
      return false;
    }

    const candidateUserId = normalizeTelegramId(text);

    if (!candidateUserId) {
      await sendAuthorizedText(chatId, userId, buildInvalidTelegramIdMessage());
      return true;
    }

    const result =
      pendingAction === "adduser"
        ? await addAuthorizedUser(userId, candidateUserId)
        : await removeAuthorizedUser(candidateUserId);

    clearPendingAdminAction(userId);
    await sendAuthorizedText(chatId, userId, result);
    return true;
  };

  const handleAuthorizedCommand = async (message, parsedCommand) => {
    const userId = normalizeTelegramId(message.from?.id);
    const chatId = normalizeTelegramId(message.chat?.id);
    const adminUser = isAdmin(userId);
    const messageText = normalizeText(message.text || "");

    if (!chatId || !userId) {
      return;
    }

    if (!parsedCommand) {
      if (await handlePendingAdminAction(chatId, userId, messageText)) {
        return;
      }

      await sendAuthorizedHelp(chatId, userId);
      return;
    }

    switch (parsedCommand.command) {
      case "/start":
        clearPendingAdminAction(userId);
        await sendAuthorizedStart(chatId, userId);
        return;
      case "/help":
        clearPendingAdminAction(userId);
        await sendAuthorizedHelp(chatId, userId);
        return;
      case "/myid":
        clearPendingAdminAction(userId);
        await sendAuthorizedText(chatId, userId, buildMyIdMessage(userId));
        return;
      case "/users":
        clearPendingAdminAction(userId);
        await sendAuthorizedText(
          chatId,
          userId,
          adminUser
            ? buildUsersListMessage()
            : buildOnlyAdminsCanViewUsersMessage(),
        );
        return;
      case "/admins":
        clearPendingAdminAction(userId);
        await sendAuthorizedText(
          chatId,
          userId,
          adminUser
            ? buildAdminsListMessageText()
            : buildOnlyAdminsCanViewAdminsMessage(),
        );
        return;
      case "/adduser_prompt":
        clearPendingAdminAction(userId);
        if (!adminUser) {
          await sendAuthorizedText(
            chatId,
            userId,
            buildOnlyAdminsCanAddUsersMessage(),
          );
          return;
        }

        setPendingAdminAction(userId, "adduser");
        await sendAuthorizedText(chatId, userId, buildAddUserPromptMessage());
        return;
      case "/adduser":
        clearPendingAdminAction(userId);
        await sendAuthorizedText(
          chatId,
          userId,
          adminUser
            ? await addAuthorizedUser(userId, parsedCommand.args[0])
            : buildOnlyAdminsCanAddUsersMessage(),
        );
        return;
      case "/removeuser_prompt":
        clearPendingAdminAction(userId);
        if (!adminUser) {
          await sendAuthorizedText(
            chatId,
            userId,
            buildOnlyAdminsCanRemoveUsersMessage(),
          );
          return;
        }

        setPendingAdminAction(userId, "removeuser");
        await sendAuthorizedText(chatId, userId, buildRemoveUserPromptMessage());
        return;
      case "/removeuser":
        clearPendingAdminAction(userId);
        await sendAuthorizedText(
          chatId,
          userId,
          adminUser
            ? await removeAuthorizedUser(parsedCommand.args[0])
            : buildOnlyAdminsCanRemoveUsersMessage(),
        );
        return;
      case "/cancel":
        clearPendingAdminAction(userId);
        await sendAuthorizedText(chatId, userId, buildCancelActionMessage());
        return;
      default:
        clearPendingAdminAction(userId);
        await sendAuthorizedHelp(chatId, userId);
    }
  };

  const handleUnauthorizedUser = async (message, parsedCommand) => {
    const userId = normalizeTelegramId(message.from?.id);
    const chatId = normalizeTelegramId(message.chat?.id);

    if (!chatId || !userId) {
      return;
    }

    if (parsedCommand?.command === "/myid" || parsedCommand?.command === "/help") {
      await sendUnauthorizedText(
        chatId,
        parsedCommand.command === "/myid"
          ? buildMyIdMessage(userId)
          : buildUnauthorizedMessage(userId),
      );
      return;
    }

    await sendUnauthorizedText(chatId, buildUnauthorizedMessage(userId));
  };

  const handleUpdate = async (update) => {
    const message = update?.message;

    if (!message?.from || !message?.chat) {
      return;
    }

    await accessStore.rememberUser(message.from);

    const parsedCommand =
      extractCommand(message.text || "") || extractKeyboardCommand(message.text || "");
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
    try {
      await registerBotCommands();
    } catch (error) {
      console.error("Failed to register Telegram commands:", error.message);
    }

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
