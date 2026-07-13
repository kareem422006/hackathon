const generateEmailTemplate = ({ name, email, actionMessage, code }) => {
  const userName = name ? name.split(' ')[0] : 'User';

  return `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; border: 1px solid #eaeaea; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
      
      <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #00629B;">
        <h2 style="color: #00629B; margin: 0; font-size: 24px; letter-spacing: 1px;">IEEE Hackathon</h2>
      </div>
      
      <div style="padding: 30px 10px; color: #333333;">
        <p style="font-size: 16px; margin-bottom: 20px;">Hello ${userName},</p>
        
        <p style="font-size: 16px; line-height: 1.5; margin-bottom: 30px;">
          ${actionMessage}
        </p>
        
        <div style="text-align: center; margin: 40px 0;">
          <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #ffffff; background-color: #00629B; padding: 15px 30px; border-radius: 6px; display: inline-block;">
            ${code}
          </span>
        </div>
        
        <p style="font-size: 14px; color: #555555; text-align: center; margin-top: 20px;">
          <strong>Security Note:</strong> This code will expire in 10 minutes. Please do not share this code with anyone.
        </p>
      </div>
      
      <div style="padding-top: 20px; border-top: 1px solid #eaeaea; text-align: center;">
        <p style="font-size: 12px; color: #888888; line-height: 1.4; margin: 0 0 10px 0;">
          This email was sent to <a href="mailto:${email}" style="color: #00629B; text-decoration: none;">${email}</a> because a request was made associated with this account.
        </p>
        <p style="font-size: 12px; color: #888888; line-height: 1.4; margin: 0;">
          If you did not make this request, you can safely ignore and delete this email. Your account remains secure.
        </p>
        <p style="font-size: 12px; color: #aaaaaa; margin-top: 15px;">
          &copy; ${new Date().getFullYear()} IEEE Hackathon Team. All rights reserved.
        </p>
      </div>
      
    </div>
  `;
};

module.exports = generateEmailTemplate;