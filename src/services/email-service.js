const { Resend } = require("resend");

const { escapeHtml } = require("../utils/normalizers");

const buildEmailSubject = ({ name }) => `New lead from website: ${name}`;

const buildEmailText = ({ email, name, phone }) =>
  [
    "New lead from website",
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
  ].join("\n");

const buildEmailHtml = ({ email, name, phone }) => `
  <h2>New lead from website</h2>
  <p><strong>Name:</strong> ${escapeHtml(name)}</p>
  <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
  <p><strong>Email:</strong> ${escapeHtml(email)}</p>
`;

const createEmailService = ({ from, leadRecipients, resendApiKey }) => {
  const resend = new Resend(resendApiKey);

  const sendLead = async ({ email, name, phone }) => {
    const { error } = await resend.emails.send({
      from,
      html: buildEmailHtml({ email, name, phone }),
      replyTo: email,
      subject: buildEmailSubject({ name }),
      text: buildEmailText({ email, name, phone }),
      to: leadRecipients,
    });

    if (error) {
      throw new Error(`Resend email delivery failed: ${error.message}`);
    }
  };

  return {
    sendLead,
  };
};

module.exports = {
  createEmailService,
};
