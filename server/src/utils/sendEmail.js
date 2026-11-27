/*
 * Sends an email using SMTP settings from .env.
 * Development without SMTP: the email is printed in the terminal instead,
 * so password reset can still be tested.
 */
const nodemailer = require('nodemailer');
const { env } = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  if (!env.smtp.host) {
    if (env.isProduction) throw new Error('Email service is not configured (SMTP_HOST is empty)');
    if (!env.isTest) {
      console.log('\n================ EMAIL (development mode — not actually sent) ================');
      console.log(`To:      ${to}\nSubject: ${subject}\n\n${text}`);
      console.log('==============================================================================\n');
    }
    return { delivered: false, loggedToConsole: true };
  }

  await getTransporter().sendMail({ from: env.smtp.from, to, subject, text, html });
  return { delivered: true };
}

module.exports = sendEmail;
