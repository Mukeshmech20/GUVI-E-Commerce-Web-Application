const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter;
const smtpConfigured = () => Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
  }
  return transporter;
}

/** Sends an email when SMTP is configured. Returns true if it was sent. */
async function sendEmail({ to, subject, text }) {
  if (!smtpConfigured()) return false;
  await getTransporter().sendMail({ from: config.smtp.from, to, subject, text });
  return true;
}

module.exports = { sendEmail, smtpConfigured };
