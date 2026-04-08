const normalizeText = (value) =>
  String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeEmail = (value) => normalizeText(value).toLowerCase();

const normalizePhone = (value) => {
  const compactValue = normalizeText(value).replace(/[^\d+]/g, "");
  const hasLeadingPlus = compactValue.startsWith("+");
  const digitsOnly = compactValue.replace(/\D/g, "");

  if (!digitsOnly) {
    return "";
  }

  return `${hasLeadingPlus ? "+" : ""}${digitsOnly}`;
};

const normalizeOrigin = (value) => {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return null;
  }
};

const normalizeTelegramId = (value) => {
  const normalizedValue = normalizeText(value);
  return /^-?\d+$/.test(normalizedValue) ? normalizedValue : null;
};

const parseCommaSeparatedValues = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isValidPhone = (value) => /^\+?\d{6,20}$/.test(value);

module.exports = {
  escapeHtml,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizeOrigin,
  normalizePhone,
  normalizeTelegramId,
  normalizeText,
  parseCommaSeparatedValues,
};
