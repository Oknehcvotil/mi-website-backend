const buildLeadText = ({ email, name, phone }) =>
  [
    "🚀 New Lead from Website",
    "━━━━━━━━━━━━━━",
    `👤 Client: ${name}`,
    `📞 Call: ${phone}`,
    `📧 Email: ${email}`,
    "━━━━━━━━━━━━━━",
  ].join("\n");

const createLeadNotifier = ({ telegramAccessService, telegramClient }) => {
  const sendLeadToTelegram = async ({ email, name, phone }) => {
    const recipients = telegramAccessService.getAuthorizedRecipientIds();

    if (recipients.length === 0) {
      throw new Error("No authorized Telegram recipients configured");
    }

    const text = buildLeadText({ email, name, phone });
    const results = await Promise.allSettled(
      recipients.map((chatId) => telegramClient.sendText(chatId, text)),
    );
    const successfulCount = results.filter(
      (result) => result.status === "fulfilled",
    ).length;
    const failedRecipients = results
      .map((result, index) =>
        result.status === "rejected"
          ? {
              chatId: recipients[index],
              message: result.reason?.message || String(result.reason),
            }
          : null,
      )
      .filter(Boolean);

    if (successfulCount === 0) {
      throw new Error("Lead delivery failed for all authorized Telegram users");
    }

    if (failedRecipients.length > 0) {
      console.error("Partial Telegram delivery failure:", failedRecipients);
    }
  };

  const sendLead = async (lead) => {
    await sendLeadToTelegram(lead);
  };

  return {
    sendLead,
  };
};

module.exports = {
  createLeadNotifier,
};
