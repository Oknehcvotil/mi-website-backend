const fs = require("fs/promises");

const {
  normalizeTelegramId,
  normalizeText,
} = require("../utils/normalizers");

const createEmptyState = () => ({
  knownUsers: {},
  users: {},
});

const createTelegramUserSnapshot = (user) => ({
  firstName: normalizeText(user?.first_name),
  id: normalizeTelegramId(user?.id),
  lastName: normalizeText(user?.last_name),
  updatedAt: new Date().toISOString(),
  username: normalizeText(user?.username).replace(/^@/, ""),
});

const createAccessStore = ({ accessFilePath, dataDirPath }) => {
  let state = createEmptyState();

  const persist = async () => {
    await fs.mkdir(dataDirPath, { recursive: true });
    await fs.writeFile(accessFilePath, JSON.stringify(state, null, 2), "utf8");
  };

  const initialize = async () => {
    await fs.mkdir(dataDirPath, { recursive: true });

    try {
      const fileContent = await fs.readFile(accessFilePath, "utf8");
      const parsedContent = JSON.parse(fileContent);

      state = {
        knownUsers: parsedContent?.knownUsers || {},
        users: parsedContent?.users || {},
      };
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }

      state = createEmptyState();
      await persist();
    }
  };

  const rememberUser = async (user) => {
    const snapshot = createTelegramUserSnapshot(user);

    if (!snapshot.id) {
      return;
    }

    state.knownUsers[snapshot.id] = {
      ...(state.knownUsers[snapshot.id] || {}),
      ...snapshot,
    };

    if (state.users[snapshot.id]) {
      state.users[snapshot.id] = {
        ...state.users[snapshot.id],
        ...snapshot,
        addedAt: state.users[snapshot.id].addedAt,
        addedBy: state.users[snapshot.id].addedBy,
      };
    }

    await persist();
  };

  const addUser = async (userId, addedBy) => {
    const normalizedId = normalizeTelegramId(userId);

    if (!normalizedId) {
      return null;
    }

    const existingUser = state.users[normalizedId] || {};
    const knownUser = state.knownUsers[normalizedId] || {};

    state.users[normalizedId] = {
      ...knownUser,
      ...existingUser,
      addedAt: existingUser.addedAt || new Date().toISOString(),
      addedBy: String(addedBy),
      id: normalizedId,
    };

    await persist();

    return state.users[normalizedId];
  };

  const removeUser = async (userId) => {
    const normalizedId = normalizeTelegramId(userId);

    if (!normalizedId || !state.users[normalizedId]) {
      return false;
    }

    delete state.users[normalizedId];
    await persist();
    return true;
  };

  const hasUser = (userId) => Boolean(state.users[String(userId)]);
  const getKnownUser = (userId) => state.knownUsers[String(userId)] || null;
  const getAuthorizedUser = (userId) => state.users[String(userId)] || null;
  const listAuthorizedUserIds = () => Object.keys(state.users);

  return {
    addUser,
    getAuthorizedUser,
    getKnownUser,
    hasUser,
    initialize,
    listAuthorizedUserIds,
    rememberUser,
    removeUser,
  };
};

module.exports = {
  createAccessStore,
};
