const nodemailer = require('nodemailer');
const generateEmailTemplate = require('./emailTemplate');

const sendEmail = async (options) => {

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD
    }
  });


  const htmlContent = generateEmailTemplate({
    name: options.name,
    email: options.email,
    actionMessage: options.actionMessage,
    code: options.code
  });

 
  const mailOptions = {
    from: `Hackathon Team <${process.env.EMAIL_FROM}>`,
    to: options.email,
    subject: options.subject,
    html: htmlContent
  };


  await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;