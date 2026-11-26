const nodemailer = require('nodemailer');
const config = require('../config/config');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (config.smtp.host && config.smtp.user) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass }
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
};

const sendMail = async ({ to, subject, html, text }) => {
  const info = await getTransporter().sendMail({
    from: config.smtp.from,
    to,
    subject,
    html,
    text
  });
  if (config.nodeEnv !== 'production') {
    console.log(`[email] ${subject} -> ${to}`);
    if (info.message) console.log(info.message.toString());
  }
  return info;
};

const sendOrderConfirmation = async ({ to, orderNumber, total, paymentMethod }) => {
  return sendMail({
    to,
    subject: `FashionHub order ${orderNumber} confirmed`,
    text: `Thank you for shopping at FashionHub. Order ${orderNumber} totalling ₹${total} was placed with ${paymentMethod}.`,
    html: `<p>Thank you for shopping at FashionHub.</p>
           <p>Order <strong>${orderNumber}</strong> totalling <strong>₹${total}</strong> was placed (${paymentMethod}).</p>`
  });
};

const sendOtp = async ({ to, otp, purpose }) => {
  return sendMail({
    to,
    subject: `FashionHub ${purpose} code`,
    text: `Your FashionHub verification code is ${otp}. It expires in 10 minutes.`,
    html: `<p>Your FashionHub verification code is <strong>${otp}</strong>.</p><p>It expires in 10 minutes.</p>`
  });
};

module.exports = { sendMail, sendOrderConfirmation, sendOtp };
