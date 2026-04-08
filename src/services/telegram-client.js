const createTelegramClient = ({
  apiBaseUrl,
  botToken,
  pollRetryMs,
  pollTimeoutSeconds,
  requestTimeoutMs,
}) => {
  const buildMethodUrl = (method) => `${apiBaseUrl}/bot${botToken}/${method}`;

  const api = async (method, payload, timeoutMs = requestTimeoutMs) => {
    const response = await fetch(buildMethodUrl(method), {
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : {
          description: await response.text(),
          ok: false,
        };

    if (!response.ok || !data.ok) {
      throw new Error(
        `Telegram API error in ${method}: ${data.description || response.status}`,
      );
    }

    return data.result;
  };

  const sendText = async (chatId, text) => {
    await api("sendMessage", {
      chat_id: chatId,
      disable_web_page_preview: true,
      text,
    });
  };

  const delay = (timeoutMs) =>
    new Promise((resolve) => {
      setTimeout(resolve, timeoutMs);
    });

  const startPolling = async (onUpdate) => {
    let updateOffset = 0;

    while (true) {
      try {
        const updates = await api(
          "getUpdates",
          {
            allowed_updates: ["message"],
            offset: updateOffset,
            timeout: pollTimeoutSeconds,
          },
          (pollTimeoutSeconds + 10) * 1000,
        );

        for (const update of updates) {
          updateOffset = update.update_id + 1;

          try {
            await onUpdate(update);
          } catch (error) {
            console.error("Failed to handle Telegram update:", error);
          }
        }
      } catch (error) {
        console.error("Telegram polling error:", error.message);
        await delay(pollRetryMs);
      }
    }
  };

  return {
    sendText,
    startPolling,
  };
};

module.exports = {
  createTelegramClient,
};
