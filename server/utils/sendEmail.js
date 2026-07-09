import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
  const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
      user: process.env.EMAIL_USER || 'lovishgoyaldev@gmail.com',
      pass: process.env.EMAIL_PASS || 'wflmsgeceuha zjgb', // strip spaces just in case or use exact
    },
  });

  // Normalize app password in case user inputs spaces
  const passwordClean = (process.env.EMAIL_PASS || 'wflm sgec euha zjgb').trim();

  transporter.set('oauth2_active', false);
  transporter.options.auth.pass = passwordClean;

  const mailOptions = {
    from: `"Evrly GiftStore" <${process.env.EMAIL_USER || 'lovishgoyaldev@gmail.com'}>`,
    to: options.email,
    subject: options.subject,
    html: options.html,
  };

  await transporter.sendMail(mailOptions);
};

export default sendEmail;
