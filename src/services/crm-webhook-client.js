const createCrmWebhookClient = ({ requestTimeoutMs, webhookUrl }) => {
  const sendLead = async (lead) => {
    const response = await fetch(webhookUrl, {
      body: JSON.stringify(lead),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
      signal: AbortSignal.timeout(requestTimeoutMs),
    });

    if (!response.ok) {
      const responseText = await response.text();
      const message = responseText.trim();

      throw new Error(
        `CRM webhook error: ${response.status}${message ? ` ${message}` : ""}`,
      );
    }
  };

  return {
    sendLead,
  };
};

module.exports = {
  createCrmWebhookClient,
};
