import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Configure email transporter
    // For development, use Ethereal (fake SMTP)
    // For production, use real SMTP (Gmail, SendGrid, etc.)
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || 'your-email@example.com',
        pass: process.env.SMTP_PASS || 'your-password',
      },
    });
  }

  /**
   * Send OTP verification email
   */
  async sendVerificationOTP(email: string, otp: string, fullName: string) {
    try {
      const info = await this.transporter.sendMail({
        from: `"Business Registration System" <${process.env.SMTP_FROM || 'noreply@business.com'}>`,
        to: email,
        subject: 'Verify Your Email - OTP Code',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .otp-box { background: white; border: 2px dashed #667eea; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
                .otp-code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
                .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🔐 Email Verification</h1>
                </div>
                <div class="content">
                  <h2>Hello ${fullName}!</h2>
                  <p>Thank you for registering with our Business Registration System.</p>
                  <p>To complete your registration, please verify your email address using the OTP code below:</p>
                  
                  <div class="otp-box">
                    <p style="margin: 0; font-size: 14px; color: #666;">Your OTP Code</p>
                    <div class="otp-code">${otp}</div>
                    <p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">Valid for 10 minutes</p>
                  </div>
                  
                  <p><strong>Important:</strong></p>
                  <ul>
                    <li>This OTP is valid for <strong>10 minutes</strong></li>
                    <li>Do not share this code with anyone</li>
                    <li>If you didn't request this, please ignore this email</li>
                  </ul>
                  
                  <div class="footer">
                    <p>© ${new Date().getFullYear()} Business Registration System. All rights reserved.</p>
                    <p>This is an automated email. Please do not reply.</p>
                  </div>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `
          Hello ${fullName}!
          
          Thank you for registering with our Business Registration System.
          
          Your OTP verification code is: ${otp}
          
          This code is valid for 10 minutes.
          
          If you didn't request this, please ignore this email.
          
          © ${new Date().getFullYear()} Business Registration System
        `,
      });

      console.log('✅ Verification OTP email sent:', info.messageId);
      console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
      
      return {
        success: true,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info),
      };
    } catch (error) {
      console.error('❌ Error sending verification OTP email:', error);
      throw new Error('Failed to send verification email');
    }
  }

  /**
   * Send login OTP email
   */
  async sendLoginOTP(email: string, otp: string, fullName: string) {
    try {
      const info = await this.transporter.sendMail({
        from: `"Business Registration System" <${process.env.SMTP_FROM || 'noreply@business.com'}>`,
        to: email,
        subject: 'Login Verification - OTP Code',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .otp-box { background: white; border: 2px dashed #11998e; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
                .otp-code { font-size: 32px; font-weight: bold; color: #11998e; letter-spacing: 8px; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
                .alert { background: #fff3cd; border-left: 4px solid #ffc107; padding: 12px; margin: 15px 0; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🔑 Login Verification</h1>
                </div>
                <div class="content">
                  <h2>Hello ${fullName}!</h2>
                  <p>Someone is trying to log in to your account. If this was you, please use the OTP code below:</p>
                  
                  <div class="otp-box">
                    <p style="margin: 0; font-size: 14px; color: #666;">Your Login OTP Code</p>
                    <div class="otp-code">${otp}</div>
                    <p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">Valid for 10 minutes</p>
                  </div>
                  
                  <div class="alert">
                    <strong>⚠️ Security Alert:</strong> If you didn't attempt to log in, please ignore this email and consider changing your password.
                  </div>
                  
                  <p><strong>Security Tips:</strong></p>
                  <ul>
                    <li>Never share your OTP code with anyone</li>
                    <li>Our team will never ask for your OTP</li>
                    <li>This code expires in 10 minutes</li>
                  </ul>
                  
                  <div class="footer">
                    <p>© ${new Date().getFullYear()} Business Registration System. All rights reserved.</p>
                    <p>This is an automated email. Please do not reply.</p>
                  </div>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `
          Hello ${fullName}!
          
          Someone is trying to log in to your account.
          
          Your login OTP code is: ${otp}
          
          This code is valid for 10 minutes.
          
          If you didn't attempt to log in, please ignore this email.
          
          © ${new Date().getFullYear()} Business Registration System
        `,
      });

      console.log('✅ Login OTP email sent:', info.messageId);
      console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
      
      return {
        success: true,
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info),
      };
    } catch (error) {
      console.error('❌ Error sending login OTP email:', error);
      throw new Error('Failed to send login OTP email');
    }
  }

  /**
   * Generate random 6-digit OTP
   */
  generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Get OTP expiry time (10 minutes from now)
   */
  getOTPExpiry(): Date {
    return new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  }
}
