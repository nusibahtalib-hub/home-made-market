/* Sends the password-reset link.
   Without SMTP settings it only prints the link in the server console (fine while developing).
   To send real emails: npm i nodemailer, then fill SMTP_* in .env (see env.example). */
async function sendResetEmail(to, link) {
  if (!process.env.SMTP_HOST) {
    console.log(`[password reset] link for ${to}: ${link}`);
    return;
  }
  const nodemailer = require("nodemailer");
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: "Reset your password / إعادة تعيين كلمة المرور - Home Made Market",
    text:
      `Open this link to choose a new password (valid for 1 hour):\n${link}\n\n` +
      `افتح هذا الرابط لاختيار كلمة مرور جديدة (صالح لمدة ساعة):\n${link}\n\n` +
      `If you did not ask for this, ignore this email. / إذا لم تطلب ذلك، تجاهل هذه الرسالة.`,
  });
}

module.exports = { sendResetEmail };
