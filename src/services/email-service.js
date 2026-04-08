const nodemailer = require("nodemailer");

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

const createEmailService = ({ from, leadRecipientsHeader, smtp }) => {
  const transport = nodemailer.createTransport({
    auth: {
      pass: smtp.pass,
      user: smtp.user,
    },
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
  });

  const sendLead = async ({ email, name, phone }) => {
    await transport.sendMail({
      from,
      html: buildEmailHtml({ email, name, phone }),
      subject: buildEmailSubject({ name }),
      text: buildEmailText({ email, name, phone }),
      to: leadRecipientsHeader,
    });
  };

  return {
    sendLead,
  };
};

module.exports = {
  createEmailService,
};
