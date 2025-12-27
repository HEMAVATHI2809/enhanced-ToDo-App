const nodemailer = require('nodemailer');

// Create transporter using SMTP with credentials from environment
const createTransporter = () => {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;

  if (!EMAIL_USER || !EMAIL_PASS) {
    console.warn('Email credentials are not set; email notifications are disabled.');
    return null;
  }

  return nodemailer.createTransport({
    host: EMAIL_HOST || 'smtp.gmail.com',
    port: Number(EMAIL_PORT) || 587,
    secure: false, // STARTTLS for port 587
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });
};

let transporter = createTransporter();

// If transporter creation fails at startup, keep app running but log it
if (transporter) {
  transporter.verify().catch((err) => {
    console.error('Email transporter verification failed:', err.message);
    transporter = null;
  });
}

const sendEmail = async ({ to, subject, text, html }) => {
  if (!transporter) {
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    text,
    html,
  });
};

module.exports = {
  sendEmail,
};

