const buildLeadText = ({ email, name, phone }) =>
  [
    "🚀 New Lead from Website",
    "━━━━━━━━━━━━━━",
    `👤 Client: ${name}`,
    `📞 Call: ${phone}`,
    `📧 Email: ${email}`,
    "━━━━━━━━━━━━━━",
  ].join("\n");

const createLeadNotifier = ({
  crmWebhookClient,
  telegramAccessService,
  telegramClient,
}) => {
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

  const sendLeadToCrm = async (lead) => {
    if (!crmWebhookClient) {
      return;
    }

    await crmWebhookClient.sendLead(lead);
  };

  const sendLead = async (lead) => {
    const deliveries = [
      {
        channel: "Telegram",
        send: () => sendLeadToTelegram(lead),
      },
    ];

    if (crmWebhookClient) {
      deliveries.push({
        channel: "CRM",
        send: () => sendLeadToCrm(lead),
      });
    }

    const results = await Promise.allSettled(
      deliveries.map((delivery) => delivery.send()),
    );
    const failedChannels = results
      .map((result, index) =>
        result.status === "rejected"
          ? {
              channel: deliveries[index].channel,
              message: result.reason?.message || String(result.reason),
            }
          : null,
      )
      .filter(Boolean);
    const successfulCount = results.filter(
      (result) => result.status === "fulfilled",
    ).length;

    if (successfulCount === 0) {
      console.error("Lead delivery failure:", failedChannels);

      throw new Error(
        `Lead delivery failed for: ${failedChannels
          .map(({ channel }) => channel)
          .join(", ")}`,
      );
    }

    if (failedChannels.length > 0) {
      console.error("Partial lead delivery failure:", failedChannels);
    }
  };

  return {
    sendLead,
  };
};

module.exports = {
  createLeadNotifier,
};
