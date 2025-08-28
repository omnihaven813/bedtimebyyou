import sgMail from '@sendgrid/mail';

// Configure SendGrid
const sendGridApiKey = process.env.SENDGRID_API_KEY;
const fromEmail = process.env.FROM_EMAIL || 'hello@bedtimebyyou.com';

if (sendGridApiKey) {
  sgMail.setApiKey(sendGridApiKey);
} else {
  console.warn('SendGrid not configured - emails will be simulated');
}

interface EmailTemplate {
  to: string;
  subject: string;
  html: string;
}

/**
 * Send payment confirmation email for one-time orders
 */
export async function sendPaymentConfirmedEmail(
  email: string, 
  orderData: { childName: string; downloadUrl?: string }
): Promise<boolean> {
  const template: EmailTemplate = {
    to: email,
    subject: 'Your Bedtime Story is Ready ✨',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
            .content { padding: 30px; background: white; }
            .button { display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🌙 Your Bedtime Story is Ready!</h1>
            </div>
            <div class="content">
              <p>Hi there!</p>
              <p>Great news! ${orderData.childName}'s personalized bedtime story has been generated and is ready for download.</p>
              <p>Your magical tale includes beautiful illustrations and is formatted perfectly for bedtime reading.</p>
              ${orderData.downloadUrl ? 
                `<a href="${orderData.downloadUrl}" class="button">Download Now</a>` :
                '<p><strong>Access your story through your account dashboard.</strong></p>'
              }
              <p>Sweet dreams!</p>
              <p>The Bedtime by You Team</p>
            </div>
            <div class="footer">
              <p>© 2025 Bedtime by You. Creating magical bedtime stories with AI.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  return sendEmail(template);
}

/**
 * Send subscription started email with Episode 1
 */
export async function sendSubscriptionStartedEmail(
  email: string,
  subscriptionData: { childName: string; episodeUrl?: string }
): Promise<boolean> {
  const template: EmailTemplate = {
    to: email,
    subject: 'Episode 1 is Ready - Your Adventure Begins! 🚀',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
            .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center; }
            .content { padding: 30px; background: white; }
            .button { display: inline-block; background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
            .episode-info { background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Your Adventure Begins!</h1>
            </div>
            <div class="content">
              <p>Welcome to ${subscriptionData.childName}'s 30-day adventure series!</p>
              <div class="episode-info">
                <h3>📖 Episode 1: Day 1</h3>
                <p>Your first episode is ready and waiting. Each day will bring a new chapter in this magical journey, building into an unforgettable adventure.</p>
              </div>
              ${subscriptionData.episodeUrl ? 
                `<a href="${subscriptionData.episodeUrl}" class="button">Read Episode 1</a>` :
                '<a href="/account" class="button">View in Account</a>'
              }
              <p><strong>What's next?</strong> Every day, a new episode will be generated automatically, continuing the story with exciting cliffhangers and new adventures.</p>
              <p>Happy reading!</p>
              <p>The Bedtime by You Team</p>
            </div>
            <div class="footer">
              <p>© 2025 Bedtime by You. 30 nights of personalized adventures await!</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  return sendEmail(template);
}

/**
 * Send magic link email for account claiming
 */
export async function sendMagicLinkEmail(
  email: string,
  magicLink: string
): Promise<boolean> {
  const template: EmailTemplate = {
    to: email,
    subject: 'Claim Your Bedtime Stories Account 🔐',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
            .header { background: linear-gradient(135deg, #6f42c1 0%, #e83e8c 100%); color: white; padding: 30px; text-align: center; }
            .content { padding: 30px; background: white; }
            .button { display: inline-block; background: #6f42c1; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: bold; }
            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
            .security-note { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Claim Your Account</h1>
            </div>
            <div class="content">
              <p>Hi there!</p>
              <p>You've purchased a bedtime story, and we've created an account for you. Click the link below to securely access your stories and manage your account.</p>
              <a href="${magicLink}" class="button">Sign In Securely</a>
              <div class="security-note">
                <strong>🔒 Security Note:</strong> This link will expire in 1 hour for your security. If you didn't request this, you can safely ignore this email.
              </div>
              <p>Once signed in, you'll be able to:</p>
              <ul>
                <li>Download your purchased stories</li>
                <li>View your subscription status</li>
                <li>Access new episodes daily</li>
                <li>Manage your account preferences</li>
              </ul>
              <p>Welcome to Bedtime by You!</p>
              <p>The Bedtime by You Team</p>
            </div>
            <div class="footer">
              <p>© 2025 Bedtime by You. Secure access to your personalized stories.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  return sendEmail(template);
}

/**
 * Send Day 30 wrap-up email with lessons learned
 */
export async function sendAdventureFinaleEmail(
  email: string,
  finaleData: { childName: string; finalPdfUrl?: string; lessonsLearned: string[] }
): Promise<boolean> {
  const template: EmailTemplate = {
    to: email,
    subject: `${finaleData.childName}'s Adventure Finale + Lessons Learned 🎓`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
            .header { background: linear-gradient(135deg, #ff6b6b 0%, #ffa726 100%); color: white; padding: 30px; text-align: center; }
            .content { padding: 30px; background: white; }
            .button { display: inline-block; background: #ff6b6b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; }
            .lessons { background: #e8f4fd; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .lesson-item { margin: 10px 0; padding: 8px 0; border-bottom: 1px solid #ccc; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Adventure Complete!</h1>
            </div>
            <div class="content">
              <p>Congratulations!</p>
              <p>${finaleData.childName} has completed their 30-day adventure journey! What an incredible experience it's been.</p>
              
              <div class="lessons">
                <h3>📚 Lessons Learned Along the Way:</h3>
                ${finaleData.lessonsLearned.map(lesson => 
                  `<div class="lesson-item">✨ ${lesson}</div>`
                ).join('')}
              </div>
              
              ${finaleData.finalPdfUrl ? 
                `<a href="${finaleData.finalPdfUrl}" class="button">Download Complete Adventure Book</a>` :
                '<p><strong>Your complete adventure book is being prepared and will be available in your account soon.</strong></p>'
              }
              
              <p>This adventure may be complete, but the memories and lessons will last forever. Thank you for letting us be part of ${finaleData.childName}'s bedtime routine.</p>
              
              <p>Sweet dreams and happy reading!</p>
              <p>The Bedtime by You Team</p>
            </div>
            <div class="footer">
              <p>© 2025 Bedtime by You. 30 nights of adventure, complete! 🌟</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  return sendEmail(template);
}

/**
 * Send account deletion confirmation email
 */
export async function sendAccountDeletionConfirmation(toEmail: string): Promise<boolean> {
  const template: EmailTemplate = {
    to: toEmail,
    subject: 'Your Bedtime by You Account Has Been Deleted',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            ${getEmailStyles()}
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">
                <h1>Bedtime by You</h1>
              </div>
              <p>Account Deletion Confirmation</p>
            </div>
            <div class="content">
              <h2>Your Account Has Been Deleted</h2>
              
              <p>This confirms that your Bedtime by You account and all associated data has been permanently deleted, including:</p>
              
              <ul style="text-align: left; display: inline-block; padding-left: 20px;">
                <li>All generated stories and PDFs</li>
                <li>Uploaded photos and voice recordings</li>
                <li>Personal information and preferences</li>
                <li>Order and subscription history</li>
              </ul>
              
              <p>This action cannot be undone. If you wish to use our service again in the future, you'll need to create a new account.</p>
              
              <p>Thank you for being part of the Bedtime by You family. We hope we brought magical moments to your child's bedtime routine.</p>
              
              <p>If you have any questions or didn't request this deletion, please contact us immediately at support@bedtimebyyou.com.</p>
              
              <p>Sweet dreams,</p>
              <p>The Bedtime by You Team</p>
            </div>
            <div class="footer">
              <p>© 2025 Bedtime by You. Making bedtime magical, one story at a time.</p>
            </div>
          </div>
        </body>
      </html>
    `
  };
  
  return sendEmail(template);
}

/**
 * Core email sending function
 */
async function sendEmail(template: EmailTemplate): Promise<boolean> {
  if (!sendGridApiKey) {
    console.log(`📧 [SIMULATED EMAIL]`);
    console.log(`To: ${template.to}`);
    console.log(`Subject: ${template.subject}`);
    console.log(`Body: [HTML content would be sent]`);
    return true; // Simulate success
  }
  
  try {
    await sgMail.send({
      to: template.to,
      from: fromEmail,
      subject: template.subject,
      html: template.html,
    });
    
    console.log(`📧 Email sent successfully to ${template.to}`);
    return true;
  } catch (error) {
    console.error('📧 Email sending failed:', error);
    return false;
  }
}