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

const buildUsersListMessage = ({ adminIds, authorizedUserIds, formatUserLine }) =>
  [
    "Admins:",
    ...adminIds.map((userId) => formatUserLine(userId)),
    "",
    "Authorized users:",
    ...(authorizedUserIds.length > 0
      ? authorizedUserIds.map((userId) => formatUserLine(userId))
      : ["- none"]),
  ].join("\n");

const buildAdminsListMessage = ({ adminIds, formatUserLine }) =>
  ["Admins:", ...adminIds.map((userId) => formatUserLine(userId))].join("\n");

const buildAddUserUsageMessage = () => "Usage: /adduser <telegram_id>";
const buildRemoveUserUsageMessage = () => "Usage: /removeuser <telegram_id>";
const buildAlreadyAdminMessage = (userId) => `User ${userId} is already admin.`;
const buildUserAddedMessage = (userId) => `User ${userId} has been added.`;
const buildUserRemovedMessage = (userId) => `User ${userId} has been removed.`;
const buildUserNotAuthorizedMessage = (userId) =>
  `User ${userId} is not in the authorized users list.`;
const buildAdminProtectedMessage = (userId) =>
  `User ${userId} is admin and cannot be removed from admin access in the bot.`;
const buildAccessGrantedMessage = () =>
  "Access granted. You can now receive leads and use /help.";
const buildAccessRemovedMessage = () =>
  "Your access to this bot has been removed by admin.";
const buildOnlyAdminsCanViewUsersMessage = () =>
  "Only admins can view the users list.";
const buildOnlyAdminsCanViewAdminsMessage = () =>
  "Only admins can view the admins list.";
const buildOnlyAdminsCanAddUsersMessage = () => "Only admins can add users.";
const buildOnlyAdminsCanRemoveUsersMessage = () =>
  "Only admins can remove users.";
const buildMyIdMessage = (userId) => `Your Telegram ID: ${userId}`;

module.exports = {
  buildAccessGrantedMessage,
  buildAccessRemovedMessage,
  buildAddUserUsageMessage,
  buildAdminHelpMessage,
  buildAdminProtectedMessage,
  buildAdminsListMessage,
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
  buildUsersListMessage,
};
