const DIVIDER = "━━━━━━━━━━━━━━";

const buildAdminHelpMessage = () =>
  [
    "🤖 MI AGENCY Bot",
    DIVIDER,
    "You are logged in as admin.",
    "",
    "Use the keyboard below or the Telegram command menu.",
    "",
    "Available actions:",
    "👥 Users - view authorized users",
    "🛡 Admins - view admins",
    "➕ Add user - grant access",
    "➖ Remove user - revoke access",
    "🆔 My ID - show your Telegram ID",
    "✖ Cancel - cancel the current action",
  ].join("\n");

const buildUserHelpMessage = () =>
  [
    "🤖 MI AGENCY Bot",
    DIVIDER,
    "You have access to this bot.",
    "",
    "Use the keyboard below or the Telegram command menu.",
    "",
    "Available actions:",
    "🆔 My ID - show your Telegram ID",
    "ℹ Help - show this message",
  ].join("\n");

const buildUnauthorizedMessage = (userId) =>
  [
    "⛔ Access denied",
    DIVIDER,
    `🆔 Your Telegram ID: ${userId}`,
    "",
    "Send this ID to an admin so they can add you.",
  ].join("\n");

const buildSection = (title, lines) => [title, ...(lines.length > 0 ? lines : ["• none"])];

const buildUsersListMessage = ({ adminIds, authorizedUserIds, formatUserLine }) =>
  [
    "👥 Access Overview",
    DIVIDER,
    ...buildSection(
      `🛡 Admins (${adminIds.length})`,
      adminIds.map((userId) => formatUserLine(userId)),
    ),
    "",
    ...buildSection(
      `👤 Authorized Users (${authorizedUserIds.length})`,
      authorizedUserIds.map((userId) => formatUserLine(userId)),
    ),
    "",
    "Tip: users can send /myid to share their Telegram ID with you.",
  ].join("\n");

const buildAdminsListMessage = ({ adminIds, formatUserLine }) =>
  [
    "🛡 Admin List",
    DIVIDER,
    ...buildSection(
      `Admins (${adminIds.length})`,
      adminIds.map((userId) => formatUserLine(userId)),
    ),
  ].join("\n");

const buildAddUserUsageMessage = () => "Usage: /adduser <telegram_id>";
const buildRemoveUserUsageMessage = () => "Usage: /removeuser <telegram_id>";
const buildAddUserPromptMessage = () =>
  [
    "➕ Add user",
    DIVIDER,
    "Send the Telegram ID of the user you want to add.",
    "Example: 123456789",
  ].join("\n");
const buildRemoveUserPromptMessage = () =>
  [
    "➖ Remove user",
    DIVIDER,
    "Send the Telegram ID of the user you want to remove.",
    "Example: 123456789",
  ].join("\n");
const buildCancelActionMessage = () => "✖ Action cancelled.";
const buildInvalidTelegramIdMessage = () =>
  "Please send a valid Telegram ID or press Cancel.";
const buildAlreadyAdminMessage = (userId) => `User ${userId} is already admin.`;
const buildUserAddedMessage = (userId) =>
  [
    "✅ User added",
    DIVIDER,
    `Telegram ID: ${userId}`,
  ].join("\n");
const buildUserRemovedMessage = (userId) =>
  [
    "✅ User removed",
    DIVIDER,
    `Telegram ID: ${userId}`,
  ].join("\n");
const buildUserNotAuthorizedMessage = (userId) =>
  `User ${userId} is not in the authorized users list.`;
const buildAdminProtectedMessage = (userId) =>
  `User ${userId} is admin and cannot be removed from admin access in the bot.`;
const buildAccessGrantedMessage = () =>
  [
    "✅ Access granted",
    DIVIDER,
    "You can now receive leads and use this bot.",
    "Press /start to open the menu.",
  ].join("\n");
const buildAccessRemovedMessage = () =>
  [
    "⛔ Access removed",
    DIVIDER,
    "Your access to this bot has been removed by an admin.",
  ].join("\n");
const buildOnlyAdminsCanViewUsersMessage = () =>
  "Only admins can view the users list.";
const buildOnlyAdminsCanViewAdminsMessage = () =>
  "Only admins can view the admins list.";
const buildOnlyAdminsCanAddUsersMessage = () => "Only admins can add users.";
const buildOnlyAdminsCanRemoveUsersMessage = () =>
  "Only admins can remove users.";
const buildMyIdMessage = (userId) =>
  [
    "🆔 Your Telegram ID",
    DIVIDER,
    String(userId),
  ].join("\n");

module.exports = {
  buildAccessGrantedMessage,
  buildAccessRemovedMessage,
  buildAddUserPromptMessage,
  buildAddUserUsageMessage,
  buildAdminHelpMessage,
  buildAdminProtectedMessage,
  buildAdminsListMessage,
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
  buildUsersListMessage,
};
