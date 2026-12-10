import nodemailer from 'nodemailer';
import { generateQrMatrix } from '../utils/qrCode.js';

/**
 * Configure Nodemailer Transporter
 * - If GMAIL_USER and GMAIL_APP_PASSWORD are set in .env, sends directly via Gmail SMTP.
 * - Otherwise, operates in Development Mode with full terminal logging.
 */
const getSenderAddress = () => {
  const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;
  if (gmailUser) {
    return `"Government of India • JanSahayata (CPGRAMS)" <${gmailUser}>`;
  }
  return process.env.EMAIL_FROM || '"Government of India • JanSahayata" <no-reply@jansahayata.gov.in>';
};


const createTransporter = () => {
  const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;
  const rawPass = process.env.GMAIL_APP_PASSWORD || '';
  const gmailPass = rawPass.replace(/\s+/g, '');

  if (gmailUser && gmailPass) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass
      }
    });
  }

  // Fallback / Development SMTP (Ethereal test or console)
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    auth: {
      user: process.env.SMTP_USER || 'ethereal.user@ethereal.email',
      pass: process.env.SMTP_PASS || 'ethereal_password'
    }
  });
};

/**
 * Send Official Government Onboarding Email with Temporary Credentials
 */
export const sendOfficerWelcomeEmail = async ({
  name,
  email,
  employeeId,
  departmentName,
  designation,
  temporaryPassword,
  loginUrl = 'http://localhost:5173/staff/login'
}) => {
  try {
    const transporter = createTransporter();

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Official Credential Issuance - JanSahayata (CPGRAMS)</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 24px 28px; }
    .top-strip { font-size: 11px; color: #cbd5e1; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
    .brand-title { font-size: 22px; font-weight: 800; color: #ffffff; margin: 0; }
    .brand-sub { font-size: 12px; color: #f59e0b; font-weight: 600; margin-top: 4px; }
    .content { padding: 32px 28px; line-height: 1.6; }
    .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
    .intro { font-size: 13px; color: #475569; margin-bottom: 24px; }
    .card-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px; }
    .detail-row { display: flex; justify-content: space-between; font-size: 12px; padding: 6px 0; border-bottom: 1px dashed #e2e8f0; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #64748b; font-weight: 600; }
    .detail-value { color: #0f172a; font-weight: 700; }
    .temp-pass-box { background: #fef3c7; border: 1px solid #fde68a; border-radius: 8px; padding: 14px; text-align: center; margin: 20px 0; }
    .temp-pass-label { font-size: 11px; text-transform: uppercase; font-weight: 700; color: #92400e; letter-spacing: 0.5px; margin-bottom: 4px; }
    .temp-pass-val { font-family: monospace; font-size: 18px; font-weight: 800; color: #78350f; letter-spacing: 1px; }
    .action-wrap { text-align: center; margin: 28px 0; }
    .action-btn { display: inline-block; background: #0b2545; color: #ffffff !important; padding: 12px 32px; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 6px; }
    .security-note { font-size: 11px; color: #64748b; background: #eff6ff; border-left: 3px solid #3b82f6; padding: 10px 14px; border-radius: 0 6px 6px 0; margin-top: 24px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 20px 28px; text-align: center; line-height: 1.5; border-top: 1px solid #163b6b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <div class="top-strip">भारत सरकार | Government of India • DARPG</div>
      <h1 class="brand-title">JanSahayata <span style="font-size: 16px; font-weight: normal; color: #93c5fd;">जनसहायता</span></h1>
      <div class="brand-sub">Centralized Public Grievance Redress and Monitoring System (CPGRAMS)</div>
    </div>

    <div class="content">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <span style="font-size: 10px; color: #475569; font-family: monospace; background: #e2e8f0; padding: 4px 8px; border-radius: 4px; font-weight: 700;">
          DISPATCH REF: GOI/DARPG/JNS/2026/OFF-${employeeId}
        </span>
        <span style="font-size: 10px; color: #046a38; font-weight: 700;">
          CONFIDENTIAL • AUTHORIZED PERSONNEL
        </span>
      </div>

      <div class="greeting">Official Credential Issuance Notice</div>
      <p class="intro">
        Dear <strong>${name}</strong>,<br>
        Under the authority of the Ministry of Personnel, Public Grievances & Pensions (DARPG), you have been designated as a Departmental Grievance Officer on the JanSahayata CPGRAMS Portal. Below are your authorized administrative credentials.
      </p>

      <div class="card-box">
        <div class="detail-row">
          <span class="detail-label">Designated Officer:</span>
          <span class="detail-value">${name}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Official Employee ID:</span>
          <span class="detail-value" style="font-family: monospace; color: #0b2545;">${employeeId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Assigned Department:</span>
          <span class="detail-value">${departmentName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Official Designation:</span>
          <span class="detail-value">${designation || 'Grievance Redressal Officer'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Official Login Email:</span>
          <span class="detail-value" style="font-family: monospace;">${email}</span>
        </div>
      </div>

      <div class="temp-pass-box">
        <div class="temp-pass-label">Your Temporary Access Password</div>
        <div class="temp-pass-val">${temporaryPassword}</div>
      </div>

      <div class="action-wrap">
        <a href="${loginUrl}" class="action-btn" target="_blank">
          Access Official Portal & Set New Password →
        </a>
      </div>

      <p style="font-size: 12px; color: #64748b; text-align: center;">
        Direct URL: <a href="${loginUrl}" style="color: #0b2545; word-break: break-all;">${loginUrl}</a>
      </p>

      <div class="security-note">
        <strong>Confidentiality & Security Directive:</strong> This temporary access password was generated automatically by the Central Government cryptographic engine. Even the Super Administrator or onboarding personnel <strong>do not have visibility of or access to this password</strong>. It is delivered exclusively to your personal inbox. Upon logging in for the first time, you will be mandated to configure your confidential permanent password.
      </div>
    </div>

    <div class="footer">
      This is an automated official transmission from the Ministry of Personnel, Public Grievances & Pensions.<br>
      © 2026 JanSahayata Grievance Intelligence Directorate • Government of India. All rights reserved.
    </div>
  </div>
</body>
</html>
    `;

    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const plainTextContent = `Hello ${name},

You have been registered as an authorized Grievance Redressal Officer on the JanSahayata Government Portal.

Your Official Credentials:
- Official Employee ID: ${employeeId}
- Assigned Department: ${departmentName}
- Official Designation: ${designation || 'Grievance Redressal Officer'}
- Official Login Email: ${email}
- Temporary Initial Password: ${temporaryPassword}

Direct Login Portal: ${loginUrl}

Mandatory Security Notice:
This temporary password was generated automatically by the system. Administrators do not have access to this password. You will be prompted to set your permanent private password immediately upon your first sign-in.

Government of India • Ministry of Personnel, Public Grievances & Pensions
JanSahayata Grievance Redressal Directorate`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Portal: Authorized Officer Credentials (${employeeId})`,
      text: plainTextContent,
      html: htmlContent,
      headers: {
        'X-Mailer': 'JanSahayata Government Portal Mailer',
        'X-Priority': '3'
      }
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Live Gmail sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      // In development mode when Gmail app password is not configured in .env, log credentials cleanly
      console.log(`\n============================================================`);
      console.log(`[EmailService - DEV PREVIEW MODE]`);
      console.log(`To: ${email}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Temporary Password: ${temporaryPassword}`);
      console.log(`Login URL: ${loginUrl}`);
      console.log(`(Configure GMAIL_USER and GMAIL_APP_PASSWORD in server/.env for live inbox dispatch)`);
      console.log(`============================================================\n`);
      return { success: true, mode: 'preview_mode', temporaryPassword, email };
    }
  } catch (error) {
    console.error('[sendOfficerWelcomeEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Real-Time 6-Digit OTP Email for Password Change
 */
export const sendOtpVerificationEmail = async ({
  name,
  email,
  otp
}) => {
  try {
    const transporter = createTransporter();

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Security Verification Code</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .brand-title { font-size: 18px; font-weight: 800; color: #ffffff; margin: 0; }
    .content { padding: 28px 24px; text-align: center; }
    .otp-box { background: #f8fafc; border: 2px dashed #0b2545; border-radius: 10px; padding: 18px; margin: 24px auto; max-width: 280px; }
    .otp-code { font-family: monospace; font-size: 32px; font-weight: 900; color: #0b2545; letter-spacing: 6px; }
    .security-note { font-size: 11px; color: #64748b; background: #fef2f2; border-left: 3px solid #ef4444; padding: 10px 14px; text-align: left; border-radius: 0 6px 6px 0; margin-top: 24px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <h1 class="brand-title">JanSahayata | Security Verification</h1>
      <p style="margin: 4px 0 0; font-size: 11px; color: #f59e0b;">Government of India • Central Public Grievance Directorate</p>
    </div>

    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin: 0 0 8px;">Password Change Authorization</h2>
      <p style="font-size: 13px; color: #475569; margin: 0;">
        Hello <strong>${name}</strong>,<br>
        A request was made to change the password for your account associated with <strong>${email}</strong>. Use the one-time verification code below to authorize this change:
      </p>

      <div class="otp-box">
        <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 6px;">Your 6-Digit Verification OTP</div>
        <div class="otp-code">${otp}</div>
      </div>

      <p style="font-size: 12px; color: #64748b; margin: 0;">
        ⏱ This verification code is valid for <strong>10 minutes</strong> only.
      </p>

      <div class="security-note">
        <strong>Security Alert:</strong> If you did not initiate this password change request, please contact the Super Administrator immediately. Never share your OTP with anyone.
      </div>
    </div>

    <div class="footer">
      © 2026 JanSahayata Grievance Intelligence Directorate • Government of India
    </div>
  </div>
</body>
</html>
    `;

    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const plainTextContent = `Hello ${name},

Your one-time verification code (OTP) for JanSahayata password update is:

${otp}

This verification code is valid for 10 minutes only.

If you did not initiate this request, please contact your portal administrator immediately.

Government of India • JanSahayata Grievance Redressal Portal`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Verification Code: ${otp}`,
      text: plainTextContent,
      html: htmlContent,
      headers: {
        'X-Mailer': 'JanSahayata Government Portal Mailer',
        'X-Priority': '3'
      }
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Live OTP sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log(`\n============================================================`);
        console.log(`[EmailService - DEV PREVIEW MODE OTP]`);
        console.log(`To: ${email}`);
        console.log(`One-Time Password (OTP): ${otp}`);
        console.log(`Valid for 10 minutes`);
        console.log(`============================================================\n`);
      }
      return { success: true, mode: 'preview_mode', email };
    }
  } catch (error) {
    console.error('[sendOtpVerificationEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Citizen Registration Email Confirmation OTP
 */
export const sendAccountConfirmationOtpEmail = async ({
  name,
  email,
  otp
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Citizen Account Confirmation</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .brand-title { font-size: 18px; font-weight: 800; color: #ffffff; margin: 0; }
    .content { padding: 28px 24px; text-align: center; }
    .otp-box { background: #f8fafc; border: 2px dashed #0b2545; border-radius: 10px; padding: 18px; margin: 24px auto; max-width: 280px; }
    .otp-code { font-family: monospace; font-size: 32px; font-weight: 900; color: #0b2545; letter-spacing: 6px; }
    .security-note { font-size: 11px; color: #64748b; background: #f0fdf4; border-left: 3px solid #22c55e; padding: 10px 14px; text-align: left; border-radius: 0 6px 6px 0; margin-top: 24px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <h1 class="brand-title">JanSahayata | Account Confirmation</h1>
      <p style="margin: 4px 0 0; font-size: 11px; color: #f59e0b;">Government of India • Central Public Grievance Directorate (CPGRAMS)</p>
    </div>

    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin: 0 0 8px;">Verify Your Email Address</h2>
      <p style="font-size: 13px; color: #475569; margin: 0; line-height: 1.5;">
        Hello <strong>${name}</strong>,<br>
        Thank you for creating an account on the <strong>JanSahayata Public Grievance Portal</strong>. Please enter the 6-digit confirmation code below to verify your email and activate your citizen account:
      </p>

      <div class="otp-box">
        <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 6px;">Account Confirmation Code</div>
        <div class="otp-code">${otp}</div>
      </div>

      <p style="font-size: 12px; color: #64748b; margin: 0;">
        ⏱ This verification code is valid for <strong>10 minutes</strong>.
      </p>

      <div class="security-note">
        <strong>Security Notice:</strong> JanSahayata will never ask for your password or verification code over the phone or email. Do not share this OTP with anyone.
      </div>
    </div>

    <div class="footer">
      © 2026 JanSahayata Citizen Redressal Directorate • Government of India
    </div>
  </div>
</body>
</html>
    `;

    const plainTextContent = `Hello ${name},

Your 6-digit verification code to confirm and activate your JanSahayata citizen account is:

${otp}

This verification code is valid for 10 minutes only.

Government of India • JanSahayata Citizen Grievance Portal`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Account Confirmation Code: ${otp}`,
      text: plainTextContent,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Registration confirmation OTP sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log(`\n============================================================`);
        console.log(`[EmailService - DEV PREVIEW MODE CITIZEN REGISTRATION OTP]`);
        console.log(`To: ${email}`);
        console.log(`Citizen: ${name}`);
        console.log(`Account Confirmation OTP: ${otp}`);
        console.log(`============================================================\n`);
      }
      return { success: true, mode: 'preview_mode', email };
    }
  } catch (error) {
    console.error('[sendAccountConfirmationOtpEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Citizen OLD Email Change Authorization OTP
 */
export const sendCitizenOldEmailChangeOtp = async ({
  name,
  email,
  otp
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Email Change Security Authorization</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .brand-title { font-size: 18px; font-weight: 800; color: #ffffff; margin: 0; }
    .content { padding: 28px 24px; text-align: center; }
    .otp-box { background: #f8fafc; border: 2px dashed #0b2545; border-radius: 10px; padding: 18px; margin: 24px auto; max-width: 280px; }
    .otp-code { font-family: monospace; font-size: 32px; font-weight: 900; color: #0b2545; letter-spacing: 6px; }
    .security-note { font-size: 11px; color: #991b1b; background: #fef2f2; border-left: 3px solid #ef4444; padding: 10px 14px; text-align: left; border-radius: 0 6px 6px 0; margin-top: 24px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <h1 class="brand-title">JanSahayata | Security Authorization</h1>
      <p style="margin: 4px 0 0; font-size: 11px; color: #f59e0b;">Government of India • Central Public Grievance Directorate (CPGRAMS)</p>
    </div>

    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin: 0 0 8px;">Authorize Email Address Change</h2>
      <p style="font-size: 13px; color: #475569; margin: 0; line-height: 1.5;">
        Hello <strong>${name}</strong>,<br>
        A request has been initiated to update the registered email address for your citizen account. Please enter the following 6-digit security code to authorize access from your current email (<strong>${email}</strong>):
      </p>

      <div class="otp-box">
        <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 6px;">Current Email Authorization Code</div>
        <div class="otp-code">${otp}</div>
      </div>

      <p style="font-size: 12px; color: #64748b; margin: 0;">
        ⏱ This authorization code is valid for <strong>10 minutes</strong>.
      </p>

      <div class="security-note">
        <strong>Security Warning:</strong> If you did not initiate this email change request, please change your password immediately or alert the Super Administrator. Never share this code.
      </div>
    </div>

    <div class="footer">
      © 2026 JanSahayata Citizen Redressal Directorate • Government of India
    </div>
  </div>
</body>
</html>
    `;

    const plainTextContent = `Hello ${name},

A request was initiated to update your citizen email address. Your security code is:

${otp}

Valid for 10 minutes. If you did not initiate this change, contact the portal administrator immediately.

Government of India • JanSahayata`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Email Change Security Code: ${otp}`,
      text: plainTextContent,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Old email change OTP sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log(`\n============================================================`);
        console.log(`[EmailService - DEV PREVIEW MODE OLD EMAIL CHANGE OTP]`);
        console.log(`To Current Email: ${email}`);
        console.log(`Security Code: ${otp}`);
        console.log(`============================================================\n`);
      }
      return { success: true, mode: 'preview_mode', email };
    }
  } catch (error) {
    console.error('[sendCitizenOldEmailChangeOtp Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Citizen NEW Email Verification OTP
 */
export const sendCitizenNewEmailVerificationOtp = async ({
  name,
  email,
  otp
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Verify New Email Address</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .brand-title { font-size: 18px; font-weight: 800; color: #ffffff; margin: 0; }
    .content { padding: 28px 24px; text-align: center; }
    .otp-box { background: #f8fafc; border: 2px dashed #0b2545; border-radius: 10px; padding: 18px; margin: 24px auto; max-width: 280px; }
    .otp-code { font-family: monospace; font-size: 32px; font-weight: 900; color: #0b2545; letter-spacing: 6px; }
    .security-note { font-size: 11px; color: #047857; background: #ecfdf5; border-left: 3px solid #10b981; padding: 10px 14px; text-align: left; border-radius: 0 6px 6px 0; margin-top: 24px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <h1 class="brand-title">JanSahayata | Verify New Email Address</h1>
      <p style="margin: 4px 0 0; font-size: 11px; color: #f59e0b;">Government of India • Central Public Grievance Directorate (CPGRAMS)</p>
    </div>

    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin: 0 0 8px;">Confirm New Email Inbox Access</h2>
      <p style="font-size: 13px; color: #475569; margin: 0; line-height: 1.5;">
        Hello <strong>${name}</strong>,<br>
        You have selected <strong>${email}</strong> as your new official citizen contact email. Enter the 6-digit verification code below in your JanSahayata portal to complete the email transfer:
      </p>

      <div class="otp-box">
        <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 6px;">New Email Verification Code</div>
        <div class="otp-code">${otp}</div>
      </div>

      <p style="font-size: 12px; color: #64748b; margin: 0;">
        ⏱ This verification code is valid for <strong>10 minutes</strong>.
      </p>

      <div class="security-note">
        <strong>Information:</strong> Once verified, all future grievance tracking updates, OTPs, and notifications will be sent to this new email address.
      </div>
    </div>

    <div class="footer">
      © 2026 JanSahayata Citizen Redressal Directorate • Government of India
    </div>
  </div>
</body>
</html>
    `;

    const plainTextContent = `Hello ${name},

Your verification code to link ${email} to your JanSahayata citizen account is:

${otp}

Valid for 10 minutes.

Government of India • JanSahayata`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `Verify Your New JanSahayata Email Address: ${otp}`,
      text: plainTextContent,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] New email verification OTP sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log(`\n============================================================`);
        console.log(`[EmailService - DEV PREVIEW MODE NEW EMAIL VERIFICATION OTP]`);
        console.log(`To New Email: ${email}`);
        console.log(`Verification Code: ${otp}`);
        console.log(`============================================================\n`);
      }
      return { success: true, mode: 'preview_mode', email };
    }
  } catch (error) {
    console.error('[sendCitizenNewEmailVerificationOtp Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Dual Notifications for Citizen Email Change Success (to both old and new emails)
 */
export const sendCitizenEmailChangeDualNotice = async ({
  name,
  oldEmail,
  newEmail,
  adminApproved = false
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    // 1. Notice to OLD email
    const oldEmailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Citizen Email Address Updated</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .content { padding: 26px 24px; line-height: 1.6; }
    .alert-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 14px; margin: 18px 0; font-size: 12px; color: #991b1b; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <h1 style="font-size: 18px; margin: 0; color: #ffffff;">JanSahayata | Security Notification</h1>
      <p style="margin: 4px 0 0; font-size: 11px; color: #f59e0b;">Government of India • CPGRAMS</p>
    </div>
    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin: 0 0 10px;">Registered Email Address Changed</h2>
      <p style="font-size: 13px; color: #475569; margin: 0;">
        Dear <strong>${name}</strong>,<br>
        This is an official confirmation that the registered email address for your JanSahayata Citizen Profile has been changed ${adminApproved ? 'with Super Administrator approval' : 'via dual-OTP verification'}.
      </p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin: 16px 0; font-size: 12px;">
        <div><strong>Former Email:</strong> <span style="font-family: monospace; color: #b91c1c;">${oldEmail}</span></div>
        <div style="margin-top: 6px;"><strong>New Registered Email:</strong> <span style="font-family: monospace; color: #047857; font-weight: bold;">${newEmail}</span></div>
      </div>
      <div class="alert-box">
        <strong>Security Notice:</strong> This former email address (${oldEmail}) will no longer be able to log in to your account. If you did NOT authorize this change, please report it immediately to the national grievance helpline: <strong>1800-11-4000</strong>.
      </div>
    </div>
    <div class="footer">© 2026 JanSahayata Grievance Directorate • Government of India</div>
  </div>
</body>
</html>
    `;

    // 2. Notice to NEW email
    const newEmailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Email Address Confirmed</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .content { padding: 26px 24px; line-height: 1.6; }
    .btn { display: inline-block; background: #ff671f; color: #ffffff !important; padding: 10px 20px; border-radius: 6px; font-weight: bold; text-decoration: none; font-size: 13px; margin-top: 14px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <h1 style="font-size: 18px; margin: 0; color: #ffffff;">JanSahayata | Email Update Confirmed</h1>
      <p style="margin: 4px 0 0; font-size: 11px; color: #f59e0b;">Government of India • CPGRAMS</p>
    </div>
    <div class="content">
      <h2 style="font-size: 16px; color: #0f172a; margin: 0 0 10px;">Welcome to Your New Login Email</h2>
      <p style="font-size: 13px; color: #475569; margin: 0;">
        Dear <strong>${name}</strong>,<br>
        Your JanSahayata Citizen Profile has been successfully updated. All future grievance updates, department notices, and tracking notifications will now arrive at <strong>${newEmail}</strong>.
      </p>
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; margin: 16px 0; font-size: 12px; color: #166534;">
        ✓ Your citizen account is active and verified under <strong>${newEmail}</strong>.
      </div>
      <div style="text-align: center;">
        <a href="${clientUrl}/citizen/login" class="btn">Log In with New Email →</a>
      </div>
    </div>
    <div class="footer">© 2026 JanSahayata Grievance Directorate • Government of India</div>
  </div>
</body>
</html>
    `;

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      await Promise.allSettled([
        transporter.sendMail({
          from: sender,
          to: oldEmail,
          replyTo: gmailUser || sender,
          subject: 'JanSahayata Citizen Email Address Updated',
          html: oldEmailHtml
        }),
        transporter.sendMail({
          from: sender,
          to: newEmail,
          replyTo: gmailUser || sender,
          subject: 'JanSahayata New Email Address Confirmed',
          html: newEmailHtml
        })
      ]);
      console.log(`[EmailService] Dual citizen email change notices sent to ${oldEmail} and ${newEmail}`);
    } else {
      console.log(`[EmailService - DEV PREVIEW MODE] Dual citizen email change notices logged for ${oldEmail} -> ${newEmail}`);
    }
  } catch (error) {
    console.error('[sendCitizenEmailChangeDualNotice Error]', error.message);
  }
};

/**
 * Send Email Update Confirmation to the OLD Email Address
 */
export const sendEmailChangeOldAddressNotice = async ({
  officerName,
  employeeId,
  departmentName,
  oldEmail,
  newEmail,
  adminNotes = ''
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Official Email Transition Notice</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 22px 26px; }
    .top-strip { font-size: 11px; color: #cbd5e1; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
    .brand-title { font-size: 20px; font-weight: 800; color: #ffffff; margin: 0; }
    .brand-sub { font-size: 12px; color: #f59e0b; font-weight: 600; margin-top: 3px; }
    .content { padding: 28px 26px; line-height: 1.6; }
    .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
    .card-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; font-size: 12px; padding: 6px 0; border-bottom: 1px dashed #e2e8f0; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #64748b; font-weight: 600; }
    .detail-value { color: #0f172a; font-weight: 700; }
    .badge-old { color: #b91c1c; font-family: monospace; background: #fee2e2; padding: 2px 6px; border-radius: 4px; font-size: 11px; }
    .badge-new { color: #047857; font-family: monospace; background: #d1fae5; padding: 2px 6px; border-radius: 4px; font-size: 11px; }
    .security-alert { font-size: 11px; color: #991b1b; background: #fef2f2; border-left: 3px solid #ef4444; padding: 12px 14px; border-radius: 0 6px 6px 0; margin-top: 20px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 18px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <div class="top-strip">भारत सरकार | Government of India • DARPG</div>
      <h1 class="brand-title">JanSahayata <span style="font-size: 15px; font-weight: normal; color: #93c5fd;">जनसहायता</span></h1>
      <div class="brand-sub">Centralized Public Grievance Redress and Monitoring System (CPGRAMS)</div>
    </div>

    <div class="content">
      <div class="greeting">Official Email Transition Notification</div>
      <p style="font-size: 13px; color: #475569;">
        Dear <strong>${officerName}</strong>,<br>
        Your formal request to update the registered official email address associated with Employee ID <strong>${employeeId}</strong> has been <strong>APPROVED</strong> by the Super Administrator.
      </p>

      <div class="card-box">
        <div class="detail-row">
          <span class="detail-label">Designated Officer:</span>
          <span class="detail-value">${officerName} (${employeeId})</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Department:</span>
          <span class="detail-value">${departmentName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Previous Login Email:</span>
          <span class="detail-value"><span class="badge-old">${oldEmail}</span></span>
        </div>
        <div class="detail-row">
          <span class="detail-label">New Official Email:</span>
          <span class="detail-value"><span class="badge-new">${newEmail}</span></span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Effective Date:</span>
          <span class="detail-value">${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</span>
        </div>
        ${adminNotes ? `
        <div class="detail-row">
          <span class="detail-label">Admin Remarks:</span>
          <span class="detail-value" style="font-style: italic;">${adminNotes}</span>
        </div>` : ''}
      </div>

      <p style="font-size: 12px; color: #475569;">
        From this point onward, sign-in to the JanSahayata Grievance Portal using this former address (<code>${oldEmail}</code>) is disabled. Please log in using your newly confirmed email: <strong>${newEmail}</strong>. Your existing account password remains active.
      </p>

      <div class="security-alert">
        <strong>Security & Audit Directive:</strong> If you did not initiate or authorize this change, please report this immediately to the Super Administrator or Cyber Security Cell at DARPG, Government of India.
      </div>
    </div>

    <div class="footer">
      Automated Security Transmission • Government of India • JanSahayata Directorate<br>
      © 2026 Ministry of Personnel, Public Grievances & Pensions. All rights reserved.
    </div>
  </div>
</body>
</html>
    `;

    const plainText = `Hello ${officerName},

Your request to change your official email address on JanSahayata (CPGRAMS) has been APPROVED by the Super Administrator.

Officer Details:
- Officer Name: ${officerName}
- Employee ID: ${employeeId}
- Department: ${departmentName}
- Previous Email: ${oldEmail}
- New Official Email: ${newEmail}
- Status: Transferred to New Address

Going forward, please log in using your new email: ${newEmail}. Your password remains unchanged.

If you did not request this update, contact your Super Administrator immediately.

Government of India • Ministry of Personnel, Public Grievances & Pensions`;

    const mailOptions = {
      from: sender,
      to: oldEmail,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Portal: Official Email Transition Notice (${employeeId})`,
      text: plainText,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Old Email transition alert sent to ${oldEmail}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      console.log(`\n============================================================`);
      console.log(`[EmailService - DEV PREVIEW MODE (OLD EMAIL NOTICE)]`);
      console.log(`To: ${oldEmail}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Notice: Account transitioned to ${newEmail}`);
      console.log(`============================================================\n`);
      return { success: true, mode: 'preview_mode' };
    }
  } catch (error) {
    console.error('[sendEmailChangeOldAddressNotice Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Email Update Confirmation to the NEW Email Address
 */
export const sendEmailChangeNewAddressNotice = async ({
  officerName,
  employeeId,
  departmentName,
  oldEmail,
  newEmail,
  adminNotes = '',
  loginUrl = 'http://localhost:5173/staff/login'
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JanSahayata Email Update Confirmed</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 22px 26px; }
    .top-strip { font-size: 11px; color: #cbd5e1; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
    .brand-title { font-size: 20px; font-weight: 800; color: #ffffff; margin: 0; }
    .brand-sub { font-size: 12px; color: #f59e0b; font-weight: 600; margin-top: 3px; }
    .content { padding: 28px 26px; line-height: 1.6; }
    .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
    .card-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 18px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; font-size: 12px; padding: 6px 0; border-bottom: 1px dashed #dcfce7; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #166534; font-weight: 600; }
    .detail-value { color: #0f172a; font-weight: 700; }
    .action-wrap { text-align: center; margin: 26px 0; }
    .action-btn { display: inline-block; background: #0b2545; color: #ffffff !important; padding: 12px 30px; font-size: 13px; font-weight: 700; text-decoration: none; border-radius: 6px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 18px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <div class="top-strip">भारत सरकार | Government of India • DARPG</div>
      <h1 class="brand-title">JanSahayata <span style="font-size: 15px; font-weight: normal; color: #93c5fd;">जनसहायता</span></h1>
      <div class="brand-sub">Centralized Public Grievance Redress and Monitoring System (CPGRAMS)</div>
    </div>

    <div class="content">
      <div class="greeting">Official Email Activation Confirmed</div>
      <p style="font-size: 13px; color: #475569;">
        Dear <strong>${officerName}</strong>,<br>
        This email confirms that <strong>${newEmail}</strong> has been successfully registered and verified as your primary official login address on the JanSahayata CPGRAMS Portal.
      </p>

      <div class="card-box">
        <div class="detail-row">
          <span class="detail-label">Officer Name:</span>
          <span class="detail-value">${officerName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Official Employee ID:</span>
          <span class="detail-value" style="font-family: monospace; color: #0b2545;">${employeeId}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Assigned Department:</span>
          <span class="detail-value">${departmentName}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Primary Login Email:</span>
          <span class="detail-value" style="font-family: monospace; color: #047857;">${newEmail}</span>
        </div>
        ${adminNotes ? `
        <div class="detail-row">
          <span class="detail-label">Approval Remarks:</span>
          <span class="detail-value" style="font-style: italic;">${adminNotes}</span>
        </div>` : ''}
      </div>

      <div class="action-wrap">
        <a href="${loginUrl}" class="action-btn" target="_blank">
          Sign In to Officer Portal →
        </a>
      </div>

      <p style="font-size: 12px; color: #64748b; text-align: center;">
        Direct URL: <a href="${loginUrl}" style="color: #0b2545;">${loginUrl}</a>
      </p>

      <p style="font-size: 12px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px;">
        <strong>Password Notice:</strong> Your existing account password remains active. You can now use your newly updated email along with your current password to access the portal.
      </p>
    </div>

    <div class="footer">
      Automated Official Transmission • Ministry of Personnel, Public Grievances & Pensions<br>
      © 2026 JanSahayata Grievance Intelligence Directorate • Government of India.
    </div>
  </div>
</body>
</html>
    `;

    const plainText = `Hello ${officerName},

Your new official email address has been successfully approved and activated on JanSahayata (CPGRAMS).

Officer Details:
- Officer Name: ${officerName}
- Employee ID: ${employeeId}
- Department: ${departmentName}
- Primary Login Email: ${newEmail}

Portal Login URL: ${loginUrl}

Your existing account password remains unchanged. You can now sign in using this email address.

Government of India • Ministry of Personnel, Public Grievances & Pensions
JanSahayata Grievance Redressal Directorate`;

    const mailOptions = {
      from: sender,
      to: newEmail,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Portal: Official Email Updated Successfully (${employeeId})`,
      text: plainText,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] New Email activation notice sent to ${newEmail}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      console.log(`\n============================================================`);
      console.log(`[EmailService - DEV PREVIEW MODE (NEW EMAIL NOTICE)]`);
      console.log(`To: ${newEmail}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Confirmation: Email active for ${employeeId}`);
      console.log(`Login URL: ${loginUrl}`);
      console.log(`============================================================\n`);
      return { success: true, mode: 'preview_mode' };
    }
  } catch (error) {
    console.error('[sendEmailChangeNewAddressNotice Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Security Alert when Account Password is changed
 */
export const sendPasswordChangedConfirmation = async ({
  name,
  email,
  role = 'User'
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;
    const timestampStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Security Alert: Account Password Updated</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
    .tricolor { height: 4px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 20px 24px; }
    .top-strip { font-size: 10px; color: #cbd5e1; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .brand-title { font-size: 18px; font-weight: 800; color: #ffffff; margin: 0; }
    .content { padding: 26px 24px; }
    .status-badge { display: inline-flex; align-items: center; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 20px; margin-bottom: 16px; }
    .detail-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; font-size: 12px; }
    .detail-row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dashed #e2e8f0; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #64748b; font-weight: 600; }
    .detail-val { color: #0f172a; font-weight: 700; }
    .security-note { font-size: 11px; color: #991b1b; background: #fef2f2; border-left: 3px solid #ef4444; padding: 10px 14px; border-radius: 0 6px 6px 0; margin-top: 18px; }
    .footer { background: #07172b; color: #94a3b8; font-size: 11px; padding: 16px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <div class="top-strip">भारत सरकार | Government of India • DARPG</div>
      <h1 class="brand-title">JanSahayata <span style="font-size: 14px; font-weight: normal; color: #93c5fd;">जनसहायता</span></h1>
    </div>

    <div class="content">
      <div class="status-badge">✓ PASSWORD UPDATED SUCCESSFULLY</div>
      
      <p style="font-size: 13px; color: #334155; margin-top: 0;">
        Dear <strong>${name}</strong>,<br>
        This security alert confirms that your login password for the JanSahayata Government Portal account associated with <strong>${email}</strong> was updated on <strong>${timestampStr} IST</strong>.
      </p>

      <div class="detail-card">
        <div class="detail-row">
          <span class="detail-label">Account User:</span>
          <span class="detail-val">${name}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Registered Email:</span>
          <span class="detail-val" style="font-family: monospace;">${email}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Verification Mode:</span>
          <span class="detail-val">Real-Time OTP Authorization</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Effective Time:</span>
          <span class="detail-val">${timestampStr} IST</span>
        </div>
      </div>

      <div class="security-note">
        <strong>Cybersecurity Directive:</strong> If you performed this password update, you can safely disregard this notice. If you did <strong>NOT</strong> authorize this change, your credentials may be compromised. Please contact the Super Administrator immediately to lock your account.
      </div>
    </div>

    <div class="footer">
      Automated Security Transmission • Government of India • JanSahayata Directorate<br>
      © 2026 Ministry of Personnel, Public Grievances & Pensions.
    </div>
  </div>
</body>
</html>
    `;

    const plainText = `Hello ${name},

Your password for your JanSahayata (CPGRAMS) account (${email}) was successfully updated on ${timestampStr} IST.

If you performed this change, no action is needed.
If you did NOT perform this update, please report to your administrator immediately.

Government of India • Ministry of Personnel, Public Grievances & Pensions`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Security Alert: Password Updated (${name})`,
      text: plainText,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Password changed notice sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      console.log(`\n============================================================`);
      console.log(`[EmailService - DEV PREVIEW (PASSWORD CHANGED NOTICE)]`);
      console.log(`To: ${email}`);
      console.log(`Notice: Password changed on ${timestampStr}`);
      console.log(`============================================================\n`);
      return { success: true, mode: 'preview_mode' };
    }
  } catch (error) {
    console.error('[sendPasswordChangedConfirmation Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Citizen Welcome Email with Project Highlights & How to File a Complaint
 */
export const sendCitizenWelcomeEmail = async ({
  name,
  email,
  phone = '',
  portalUrl = 'http://localhost:5173'
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const fileComplaintUrl = `${portalUrl}/report`;
    const trackUrl = `${portalUrl}/track`;
    const dashboardUrl = `${portalUrl}/citizen/dashboard`;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Welcome to JanSahayata - Centralized Public Grievance Portal</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 10px 25px rgba(0,0,0,0.06); }
    .tricolor { height: 5px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 28px 32px; text-align: left; }
    .top-strip { font-size: 11px; color: #cbd5e1; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px; }
    .brand-title { font-size: 26px; font-weight: 900; color: #ffffff; margin: 0; letter-spacing: -0.5px; }
    .brand-sub { font-size: 13px; color: #f59e0b; font-weight: 600; margin-top: 4px; }
    .badge { display: inline-block; background: rgba(245, 158, 11, 0.2); border: 1px solid #f59e0b; color: #fbbf24; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 2px 8px; border-radius: 4px; margin-top: 8px; }
    .content { padding: 32px; line-height: 1.6; }
    .greeting { font-size: 18px; font-weight: 800; color: #0f172a; margin-bottom: 12px; }
    .intro { font-size: 13px; color: #475569; margin-bottom: 24px; }
    
    .hero-highlight { background: linear-gradient(135deg, #0b2545 0%, #163b6b 100%); border-radius: 10px; padding: 20px; color: #ffffff; margin-bottom: 28px; }
    .hero-highlight h3 { margin: 0 0 6px 0; font-size: 15px; color: #fbbf24; font-weight: 800; }
    .hero-highlight p { margin: 0; font-size: 12px; color: #e2e8f0; line-height: 1.5; }

    .pillars-grid { margin-bottom: 28px; }
    .pillar-item { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0b2545; border-radius: 6px; padding: 12px 16px; margin-bottom: 10px; }
    .pillar-title { font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 2px; }
    .pillar-desc { font-size: 12px; color: #64748b; margin: 0; }

    .action-container { text-align: center; margin: 32px 0 20px 0; }
    .btn-primary { display: inline-block; background: #e86100; color: #ffffff !important; font-size: 14px; font-weight: 700; text-decoration: none; padding: 13px 32px; border-radius: 8px; box-shadow: 0 4px 12px rgba(232, 97, 0, 0.3); }
    .btn-secondary { display: inline-block; background: #0b2545; color: #ffffff !important; font-size: 12px; font-weight: 600; text-decoration: none; padding: 10px 22px; border-radius: 6px; margin-left: 8px; }

    .helpline-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px; text-align: center; font-size: 12px; color: #1e3a8a; margin-top: 24px; }
    .helpline-box strong { color: #1d4ed8; }

    .footer { background: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: center; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <div class="top-strip">Government of India • Ministry of Personnel, Public Grievances & Pensions</div>
      <div class="brand-title">JanSahayata <span style="font-size: 20px; font-weight: 600; color: #f8fafc;">जनसहायता</span></div>
      <div class="brand-sub">Centralized Public Grievance Redress & Monitoring System (CPGRAMS)</div>
      <span class="badge">Citizen Portal Account Activated</span>
    </div>

    <div class="content">
      <div class="greeting">Welcome, ${name}!</div>
      <div class="intro">
        Thank you for joining <strong>JanSahayata</strong>, the official single-window grievance platform of the Government of India. Your citizen account (<code>${email}</code>) has been successfully activated.
      </div>

      <div class="hero-highlight">
        <h3>🏛️ What is JanSahayata?</h3>
        <p>JanSahayata directly connects citizens to central and state government departments without intermediaries. Whether it's railway cleanliness, road damage, open drains, water leakage, or power outages — your voice is routed immediately to responsible field officers.</p>
      </div>

      <div style="font-size: 13px; font-weight: 800; color: #0b2545; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">
        Key Grievance Redressal Guarantees:
      </div>

      <div class="pillars-grid">
        <div class="pillar-item" style="border-left-color: #e86100;">
          <div class="pillar-title">1. Direct Department Routing (No Middlemen)</div>
          <p class="pillar-desc">Your complaint is analyzed with AI and instantly assigned to local executive engineers and station superintendents.</p>
        </div>

        <div class="pillar-item" style="border-left-color: #2563eb;">
          <div class="pillar-title">2. Guaranteed Resolution Time Limits (24–72 Hours)</div>
          <p class="pillar-desc">Every ticket has a strict Citizen Charter SLA. Unattended complaints automatically escalate to senior directorates.</p>
        </div>

        <div class="pillar-item" style="border-left-color: #046a38;">
          <div class="pillar-title">3. Photo Proof of Completed Work Required</div>
          <p class="pillar-desc">Government officers cannot close tickets with text only. They must upload field photos showing the problem resolved.</p>
        </div>

        <div class="pillar-item" style="border-left-color: #f59e0b;">
          <div class="pillar-title">4. Citizen Closes the Complaint</div>
          <p class="pillar-desc">You inspect the proof photos. If satisfied, you approve closure. If not, reopen or dispute with 1-click.</p>
        </div>
      </div>

      <div style="background: #f1f5f9; border-radius: 8px; padding: 18px; margin: 24px 0;">
        <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">
          📝 How to File a Grievance in 3 Simple Steps:
        </div>
        <ol style="margin: 0; padding-left: 20px; font-size: 12px; color: #475569; line-height: 1.8;">
          <li>Click <strong>"File a Grievance"</strong> below.</li>
          <li>Describe the issue in your own words, speak an audio note, or snap photos of the problem.</li>
          <li>Submit to receive an instant <strong>Unique Tracking ID (JNS-2026-XXXXXX)</strong> to monitor live 24x7 progress.</li>
        </ol>
      </div>

      <div class="action-container">
        <a href="${fileComplaintUrl}" class="btn-primary">File a Grievance Now →</a>
        <a href="${dashboardUrl}" class="btn-secondary">My Citizen Dashboard</a>
      </div>

      <div class="helpline-box">
        📞 <strong>24x7 National Toll-Free Grievance Helpline:</strong> 1800-11-4000 &bull; Railway: 139 &bull; Emergency: 112
      </div>
    </div>

    <div class="footer">
      Government of India &bull; Department of Administrative Reforms & Public Grievances (DARPG)<br>
      Centralized Public Grievance Redress And Monitoring System (CPGRAMS)<br>
      This is an official system-generated notification sent to ${email}.
    </div>
  </div>
</body>
</html>
    `;

    const plainText = `Welcome to JanSahayata, ${name}!

Your citizen account (${email}) has been activated.

JanSahayata (CPGRAMS) is the official public grievance portal of the Government of India.
Report civic issues directly to government departments (Railways, Municipal Corporation, Water, Roads, Electricity, etc.) and track resolution step-by-step.

Key Citizen Rights:
- Direct routing to responsible local officers
- Fixed resolution deadlines (24-72 hours)
- Photo proof mandatory before closing tickets
- You confirm and approve the fix

File a grievance anytime: ${fileComplaintUrl}
Track complaint status: ${trackUrl}
National Toll-Free Helpline: 1800-11-4000

Government of India • Ministry of Personnel, Public Grievances & Pensions`;

    const mailOptions = {
      from: sender,
      to: email,
      replyTo: gmailUser || sender,
      subject: `Welcome to JanSahayata: Citizen Grievance Portal Activated (${name})`,
      text: plainText,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Citizen welcome email sent to ${email}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      console.log(`\n============================================================`);
      console.log(`[EmailService - DEV PREVIEW (CITIZEN WELCOME EMAIL)]`);
      console.log(`To: ${email} (${name})`);
      console.log(`Subject: Welcome to JanSahayata: Citizen Grievance Portal Activated`);
      console.log(`File Complaint URL: ${fileComplaintUrl}`);
      console.log(`============================================================\n`);
      return { success: true, mode: 'preview_mode' };
    }
  } catch (error) {
    console.error('[sendCitizenWelcomeEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Build an official Government of India / JanSahayata 1-page PDF receipt buffer (pure Node, zero dependencies).
 */
function buildComplaintReceiptPdfBuffer({
  complaintId,
  recipientName,
  recipientEmail,
  departmentName,
  category,
  urgency,
  address,
  description,
  trackingUrl
}) {
  const esc = (val = '') =>
    String(val)
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const wrap = (text = '', maxLen = 78) => {
    const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      if ((cur ? cur.length + 1 : 0) + w.length <= maxLen) {
        cur = cur ? `${cur} ${w}` : w;
      } else {
        if (cur) lines.push(cur);
        cur = w.length > maxLen ? `${w.slice(0, maxLen - 3)}...` : w;
      }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : ['-'];
  };

  const issuedAt = new Date().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

  const ops = [];
  const textLine = (font, size, x, y, str, rgb = '0.07 0.11 0.18') => {
    ops.push(`${rgb} rg BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${esc(str)}) Tj ET`);
  };
  const rectFill = (x, y, w, h, rgb) => {
    ops.push(`${rgb} rg ${x} ${y} ${w} ${h} re f`);
  };
  const rectStroke = (x, y, w, h, rgb = '0.78 0.82 0.88', lw = 0.75) => {
    ops.push(`${rgb} RG ${lw} w ${x} ${y} ${w} ${h} re S`);
  };
  const drawCircle = (cx, cy, r, rgb = '0.12 0.23 0.54', lw = 1.2) => {
    const k = 0.55228475 * r;
    ops.push(
      `${rgb} RG ${lw} w ${cx + r} ${cy} m ` +
        `${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ` +
        `${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ` +
        `${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ` +
        `${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c S`
    );
  };

  // Outer official document border
  rectStroke(28, 28, 539, 788, '0.72 0.77 0.84', 1);

  // Tricolor top bar
  rectFill(28, 811, 180, 5, '1.0 0.40 0.12');
  rectFill(208, 811, 179, 5, '0.96 0.97 0.99');
  rectFill(387, 811, 180, 5, '0.02 0.42 0.22');

  // Official Navy Letterhead Banner
  rectFill(28, 742, 539, 69, '0.043 0.145 0.271');
  // Emblem badge circle on left
  rectFill(42, 756, 40, 40, '0.09 0.23 0.42');
  drawCircle(62, 776, 16, '0.96 0.72 0.25', 1.2);
  drawCircle(62, 776, 11, '0.96 0.72 0.25', 0.7);
  textLine('F2', 8.5, 53, 773, 'GOI', '0.96 0.72 0.25');

  textLine('F2', 8.5, 94, 791, 'GOVERNMENT OF INDIA  |  MINISTRY OF PERSONNEL, PUBLIC GRIEVANCES & PENSIONS', '0.82 0.88 0.96');
  textLine('F2', 15, 94, 770, 'JanSahayata - Official Grievance Registration Receipt', '1 1 1');
  textLine('F1', 8.5, 94, 753, 'Centralized Public Grievance Redress & Monitoring System (DARPG)', '0.96 0.72 0.25');

  // Tracking ID + Status Strip
  rectFill(40, 676, 515, 54, '0.96 0.97 0.99');
  rectStroke(40, 676, 515, 54, '0.043 0.145 0.271', 1);
  textLine('F2', 8.5, 52, 714, 'OFFICIAL GRIEVANCE REFERENCE ID', '0.35 0.42 0.52');
  textLine('F2', 19, 52, 690, complaintId || '-', '0.043 0.145 0.271');

  // Status & Priority pills on right of strip
  rectFill(345, 696, 110, 20, '0.90 0.97 0.92');
  rectStroke(345, 696, 110, 20, '0.02 0.42 0.22', 0.8);
  textLine('F2', 8.5, 357, 703, 'STATUS: SUBMITTED', '0.02 0.42 0.22');

  rectFill(463, 696, 80, 20, '0.99 0.95 0.88');
  rectStroke(463, 696, 80, 20, '0.85 0.45 0.05', 0.8);
  textLine('F2', 8.5, 471, 703, `URGENCY: ${String(urgency || 'MEDIUM').toUpperCase().slice(0, 8)}`, '0.70 0.32 0.02');

  textLine('F1', 8.5, 345, 684, `Issued On: ${issuedAt}`, '0.35 0.42 0.52');

  // Section 1: Case & Complainant Particulars (full bordered grid)
  rectFill(40, 646, 515, 18, '0.92 0.94 0.97');
  rectStroke(40, 646, 515, 18, '0.75 0.80 0.87', 0.8);
  textLine('F2', 9, 48, 652, '1. CASE & COMPLAINANT PARTICULARS', '0.043 0.145 0.271');

  const rows = [
    ['Complainant Name', recipientName || 'Citizen'],
    ['Registered Email', recipientEmail || '-'],
    ['Assigned Department', departmentName || 'Public Department'],
    ['Grievance Category', category || 'Civic Issue'],
    ['Urgency Level', urgency || 'Medium'],
    ['Incident Location', address || 'Specified Location']
  ];
  let y = 646;
  for (const [label, val] of rows) {
    const rowH = 22;
    y -= rowH;
    rectFill(40, y, 155, rowH, '0.97 0.98 0.99');
    rectStroke(40, y, 155, rowH, '0.80 0.84 0.89', 0.6);
    rectStroke(195, y, 360, rowH, '0.80 0.84 0.89', 0.6);
    textLine('F2', 9.5, 48, y + 7, label, '0.30 0.37 0.47');
    textLine('F1', 9.5, 204, y + 7, wrap(val, 58)[0], '0.07 0.11 0.18');
  }

  // Section 2: Registered Grievance Statement
  y -= 14;
  rectFill(40, y - 18, 515, 18, '0.92 0.94 0.97');
  rectStroke(40, y - 18, 515, 18, '0.75 0.80 0.87', 0.8);
  textLine('F2', 9, 48, y - 12, '2. REGISTERED GRIEVANCE STATEMENT', '0.043 0.145 0.271');

  const descLines = wrap(description || 'Registered civic grievance', 82).slice(0, 7);
  const descBoxH = Math.max(72, descLines.length * 14 + 22);
  y -= 18 + descBoxH;
  rectStroke(40, y, 515, descBoxH, '0.80 0.84 0.89', 0.8);
  let textY = y + descBoxH - 18;
  for (const line of descLines) {
    textLine('F1', 9.5, 50, textY, line, '0.12 0.16 0.24');
    textY -= 14;
  }

  // Section 3: Redressal Workflow & Live Tracking
  y -= 14;
  rectFill(40, y - 18, 515, 18, '0.92 0.94 0.97');
  rectStroke(40, y - 18, 515, 18, '0.75 0.80 0.87', 0.8);
  textLine('F2', 9, 48, y - 12, '3. REDRESSAL PROCESS & 24x7 LIVE TRACKING', '0.043 0.145 0.271');

  const trackBoxH = 92;
  y -= 18 + trackBoxH;
  rectStroke(40, y, 515, trackBoxH, '0.80 0.84 0.89', 0.8);
  textLine('F2', 9, 50, y + 72, 'Redressal Stages:', '0.25 0.32 0.42');
  textLine('F1', 9, 145, y + 72, '1. Registered & Routed  ->  2. Officer Review  ->  3. Field Action  ->  4. Citizen Verification', '0.15 0.20 0.28');
  textLine('F1', 8.5, 50, y + 54, 'Please retain your Grievance Reference ID for future correspondence and status updates.', '0.35 0.42 0.52');

  rectFill(50, y + 12, 412, 32, '0.94 0.97 1.0');
  rectStroke(50, y + 12, 412, 32, '0.68 0.79 0.92', 0.8);
  textLine('F2', 8.5, 60, y + 31, 'LIVE TRACKING LINK (Open in any browser):', '0.043 0.145 0.271');
  textLine('F1', 8.5, 60, y + 18, trackingUrl || '', '0.08 0.30 0.70');

  // Scannable QR Code on right side of Section 3
  try {
    const qrMatrix = generateQrMatrix(trackingUrl || `http://localhost:5173/complaint/${complaintId}`);
    const qrDim = qrMatrix.length;
    const qrBoxSize = 60;
    const mod = qrBoxSize / qrDim;
    const qrX = 478;
    const qrY = y + 8;
    rectFill(qrX - 3, qrY - 3, qrBoxSize + 6, qrBoxSize + 6, '1 1 1');
    rectStroke(qrX - 3, qrY - 3, qrBoxSize + 6, qrBoxSize + 6, '0.75 0.80 0.87', 0.6);
    for (let r = 0; r < qrDim; r += 1) {
      for (let c = 0; c < qrDim; c += 1) {
        if (qrMatrix[r][c]) {
          const rx = (qrX + c * mod).toFixed(2);
          const ry = (qrY + (qrDim - 1 - r) * mod).toFixed(2);
          const ms = mod.toFixed(2);
          ops.push(`0.043 0.145 0.271 rg ${rx} ${ry} ${ms} ${ms} re f`);
        }
      }
    }
    textLine('F2', 6.2, qrX + 8, qrY - 10, 'SCAN TO TRACK', '0.30 0.37 0.47');
  } catch {}

  // Section 4: Citizen Charter & Important Instructions (fills lower page cleanly)
  y -= 12;
  rectFill(40, y - 18, 515, 18, '0.92 0.94 0.97');
  rectStroke(40, y - 18, 515, 18, '0.75 0.80 0.87', 0.8);
  textLine('F2', 9, 48, y - 12, '4. CITIZEN CHARTER, SLA & IMPORTANT INSTRUCTIONS', '0.043 0.145 0.271');

  const charterBottom = 152;
  const charterTop = y - 18;
  const charterH = Math.max(82, charterTop - charterBottom);
  rectStroke(40, charterBottom, 515, charterH, '0.80 0.84 0.89', 0.8);

  let cy = charterTop - 16;
  const bullets = [
    ['1. SLA & Escalation:', 'Your grievance is monitored against departmental SLA timelines and auto-escalates if delayed.'],
    ['2. Live Updates:', 'All field inspections, officer remarks, and status transitions appear live on your tracking page.'],
    ['3. Citizen Verification:', 'After resolution, you may verify & rate the work or raise a dispute to reopen the case.'],
    ['4. Official Support:', 'Quote your Reference ID on 1800-11-4000 (24x7 Toll-Free) for any follow-up assistance.']
  ];
  for (const [bTitle, bText] of bullets) {
    textLine('F2', 8.8, 50, cy, bTitle, '0.043 0.145 0.271');
    textLine('F1', 8.8, 158, cy, bText, '0.20 0.25 0.35');
    cy -= 17;
  }

  // Official Stamp / Seal at bottom-right + Official Footer
  const sealCx = 492;
  const sealCy = 104;
  drawCircle(sealCx, sealCy, 36, '0.12 0.23 0.54', 1.5);
  drawCircle(sealCx, sealCy, 31, '0.12 0.23 0.54', 0.7);
  textLine('F2', 6.2, sealCx - 24, sealCy + 16, 'GOVT. OF INDIA', '0.12 0.23 0.54');
  textLine('F2', 5.8, sealCx - 22, sealCy + 7, 'DARPG PORTAL', '0.12 0.23 0.54');
  ops.push(`0.12 0.23 0.54 RG 0.6 w ${sealCx - 25} ${sealCy + 3} m ${sealCx + 25} ${sealCy + 3} l S`);
  textLine('F2', 6.8, sealCx - 25, sealCy - 7, 'JANSAHAYATA', '0.12 0.23 0.54');
  ops.push(`0.12 0.23 0.54 RG 0.6 w ${sealCx - 25} ${sealCy - 12} m ${sealCx + 25} ${sealCy - 12} l S`);
  textLine('F2', 6, sealCx - 19, sealCy - 21, 'E-VERIFIED', '0.02 0.42 0.22');

  // Authenticity note on bottom-left beside seal
  textLine('F2', 8.5, 40, 114, 'AUTHENTICITY & DIGITAL ACKNOWLEDGEMENT', '0.043 0.145 0.271');
  textLine('F1', 8.2, 40, 100, 'This receipt is electronically generated by the JanSahayata Grievance Portal (DARPG).', '0.32 0.38 0.48');
  textLine('F1', 8.2, 40, 88, 'No physical signature is required. Verify live status anytime using the Reference ID above.', '0.32 0.38 0.48');

  // Footer
  ops.push('0.80 0.84 0.89 RG 0.8 w 40 62 m 555 62 l S');
  textLine('F2', 8.5, 40, 48, 'Government of India - Centralized Public Grievance Redress & Monitoring System (CPGRAMS)', '0.20 0.25 0.35');
  textLine('F1', 8, 40, 36, `National Toll-Free Helpline: 1800-11-4000  |  System-Generated Official Receipt  |  Ref: ${complaintId || '-'}`, '0.40 0.45 0.55');

  const streamContent = ops.join('\n');
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

/**
 * Send Grievance Lodging Confirmation Email with Tracking ID & Direct Link
 */
export const sendComplaintConfirmationEmail = async ({
  complaintId,
  recipientEmail,
  recipientName = 'Citizen',
  departmentName = 'Public Department',
  category = 'Civic Issue',
  description = '',
  address = 'Specified Location',
  urgency = 'Medium',
  portalUrl = 'http://localhost:5173'
}) => {
  try {
    if (!recipientEmail || !recipientEmail.trim()) {
      return { success: false, message: 'No recipient email provided' };
    }

    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;

    const trackingUrl = `${portalUrl}/complaint/${complaintId}`;
    const trackPageUrl = `${portalUrl}/track?id=${complaintId}`;

    let cleanRecipientName = (recipientName || 'Citizen').trim();
    if (/verified\s*citizen/i.test(cleanRecipientName)) {
      cleanRecipientName = 'Citizen';
    }

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Grievance Registration Acknowledgement - ${complaintId}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px; color: #1e293b; }
    .container { max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 10px 25px rgba(0,0,0,0.06); }
    .tricolor { height: 5px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #ffffff; padding: 28px 32px; }
    .top-strip { font-size: 11px; color: #cbd5e1; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px; }
    .brand-title { font-size: 24px; font-weight: 900; color: #ffffff; margin: 0; }
    .brand-sub { font-size: 12px; color: #f59e0b; font-weight: 600; margin-top: 4px; }
    .content { padding: 32px; line-height: 1.6; }
    .title { font-size: 18px; font-weight: 800; color: #0f172a; margin-bottom: 12px; }
    
    .tracking-card { background: #f8fafc; border: 2px dashed #0b2545; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
    .tracking-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: 800; margin-bottom: 6px; }
    .tracking-id { font-size: 28px; font-family: monospace; font-weight: 900; color: #0b2545; letter-spacing: 1.5px; }
    
    .table-box { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    .table-box td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    .table-box td.label { width: 35%; color: #64748b; font-weight: 600; }
    .table-box td.val { width: 65%; color: #0f172a; font-weight: 700; }
    
    .btn-track { display: inline-block; background: #0b2545; color: #ffffff !important; font-size: 14px; font-weight: 700; text-decoration: none; padding: 13px 32px; border-radius: 8px; box-shadow: 0 4px 12px rgba(11, 37, 69, 0.3); }
    .footer { background: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: center; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="tricolor"></div>
    <div class="header">
      <div class="top-strip">Government of India • JanSahayata (CPGRAMS)</div>
      <div class="brand-title">Grievance Registered Successfully</div>
      <div class="brand-sub">Official Registration Acknowledgement & Tracking Pass</div>
    </div>

    <div class="content">
      <div class="title">Dear ${cleanRecipientName},</div>
      <p style="font-size: 13px; color: #475569; margin-bottom: 20px;">
        Your grievance has been officially registered in the JanSahayata National Redressal Platform. It has been prioritized and dispatched to <strong>${departmentName}</strong> for inspection.
      </p>

      <div class="tracking-card">
        <div class="tracking-label">Official Grievance Reference ID</div>
        <div class="tracking-id">${complaintId}</div>
        <div style="font-size: 11px; color: #046a38; font-weight: 700; margin-top: 6px;">✓ Active & Ingested into Department Queue</div>
      </div>

      <table class="table-box">
        <tr>
          <td class="label">Assigned Department</td>
          <td class="val">${departmentName}</td>
        </tr>
        <tr>
          <td class="label">Grievance Category</td>
          <td class="val">${category}</td>
        </tr>
        <tr>
          <td class="label">Urgency Level</td>
          <td class="val">${urgency}</td>
        </tr>
        <tr>
          <td class="label">Location</td>
          <td class="val">${address}</td>
        </tr>
        <tr>
          <td class="label">Summary</td>
          <td class="val" style="font-weight: 500; color: #334155;">${description ? (description.length > 140 ? description.substring(0, 140) + '...' : description) : 'Registered civic grievance'}</td>
        </tr>
      </table>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${trackingUrl}" class="btn-track">Track Grievance Live (24x7) →</a>
      </div>

      <p style="font-size: 12px; color: #046a38; font-weight: 600; text-align: center; margin-bottom: 10px;">
        Official PDF receipt attached: JanSahayata-${complaintId}.pdf
      </p>

      <p style="font-size: 12px; color: #64748b; text-align: center; margin-bottom: 0;">
        Or paste this URL in any browser: <br>
        <a href="${trackingUrl}" style="color: #2563eb; word-break: break-all;">${trackingUrl}</a>
      </p>
    </div>

    <div class="footer">
      Government of India &bull; Centralized Public Grievance Redress And Monitoring System (CPGRAMS)<br>
      National Toll-Free Helpline: 1800-11-4000 &bull; 24x7 Citizen Assistance
    </div>
  </div>
</body>
</html>
    `;

    const plainText = `Grievance Registration Acknowledgement

Complaint ID: ${complaintId}
Assigned Department: ${departmentName}
Category: ${category}
Urgency: ${urgency}
Location: ${address}

Track your grievance progress 24x7:
${trackingUrl}

Government of India • JanSahayata (CPGRAMS)
Toll Free: 1800-11-4000`;

    const pdfBuffer = buildComplaintReceiptPdfBuffer({
      complaintId,
      recipientName: cleanRecipientName,
      recipientEmail,
      departmentName,
      category,
      urgency,
      address,
      description,
      trackingUrl
    });

    const mailOptions = {
      from: sender,
      to: recipientEmail,
      replyTo: gmailUser || sender,
      subject: `JanSahayata Grievance Registered: ${complaintId} (${category})`,
      text: plainText,
      html: htmlContent,
      attachments: [
        {
          filename: `JanSahayata-${complaintId}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Grievance confirmation sent to ${recipientEmail} for ${complaintId}. MessageId: ${info.messageId}`);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    } else {
      console.log(`\n============================================================`);
      console.log(`[EmailService - DEV PREVIEW (GRIEVANCE CONFIRMATION)]`);
      console.log(`To: ${recipientEmail}`);
      console.log(`Complaint ID: ${complaintId}`);
      console.log(`Tracking URL: ${trackingUrl}`);
      console.log(`============================================================\n`);
      return { success: true, mode: 'preview_mode' };
    }
  } catch (error) {
    console.error('[sendComplaintConfirmationEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send email to citizen when an officer requests additional information
 */
export const sendInfoRequestEmail = async ({
  complaintId,
  recipientEmail,
  recipientName = 'Citizen',
  departmentName = 'Public Department',
  officerName = 'Department Officer',
  message
}) => {
  try {
    if (!recipientEmail) return { success: false, skipped: true };
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : null;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const detailUrl = `${frontendUrl}/complaint/${complaintId}`;

    const mailOptions = {
      from: sender,
      to: recipientEmail,
      replyTo: gmailUser || sender,
      subject: `Action Required: Additional Information Requested for ${complaintId}`,
      text: `Dear ${recipientName},\n\n${officerName} (${departmentName}) has requested additional information regarding your grievance ${complaintId}:\n\n"${message}"\n\nPlease sign in and submit your response here:\n${detailUrl}\n\nGovernment of India • JanSahayata (CPGRAMS)`,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:8px;">
        <h2 style="color:#0b2545;margin-top:0;">Additional Information Requested</h2>
        <p style="color:#334155;font-size:14px;">Dear ${recipientName},</p>
        <p style="color:#334155;font-size:14px;"><strong>${officerName}</strong> (${departmentName}) requires additional details for your grievance <strong>${complaintId}</strong>:</p>
        <blockquote style="background:#fffbeb;border-left:4px solid #f59e0b;padding:12px 16px;margin:16px 0;color:#1e293b;font-size:14px;">${message}</blockquote>
        <p style="margin:20px 0;"><a href="${detailUrl}" style="background:#0b2545;color:#ffffff;padding:10px 18px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:14px;">Reply to Officer</a></p>
        <p style="color:#64748b;font-size:12px;">Government of India • JanSahayata (CPGRAMS)</p>
      </div>`
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    }
    console.log(`[EmailService - DEV PREVIEW (INFO REQUEST)] To: ${recipientEmail} | ${complaintId}: ${message}`);
    return { success: true, mode: 'preview_mode' };
  } catch (error) {
    console.error('[sendInfoRequestEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Notify department when a citizen responds to an information request
 */
export const sendInfoResponseNotificationEmail = async ({
  complaintId,
  departmentEmail,
  departmentName = 'Public Department',
  responseMessage
}) => {
  try {
    if (!departmentEmail) {
      console.log(`[EmailService - DEPT NOTICE (INFO RESPONSE)] ${departmentName} | ${complaintId}: Citizen replied.`);
      return { success: true, mode: 'log_only' };
    }
    const transporter = createTransporter();
    const sender = getSenderAddress();
    const mailOptions = {
      from: sender,
      to: departmentEmail,
      subject: `Citizen Replied to Information Request: ${complaintId}`,
      text: `Citizen submitted additional information for grievance ${complaintId} (${departmentName}):\n\n"${responseMessage}"\n\nStatus has returned to Under Review.`
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    }
    console.log(`[EmailService - DEV PREVIEW (INFO RESPONSE)] To: ${departmentEmail} | ${complaintId}`);
    return { success: true, mode: 'preview_mode' };
  } catch (error) {
    console.error('[sendInfoResponseNotificationEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Real-Time Status Update Email to Citizen when complaint progresses, transfers, or resolves
 */
export const sendComplaintStatusUpdateEmail = async ({
  recipientEmail,
  recipientName = 'Citizen',
  complaintId,
  category = 'Civic Grievance',
  departmentName = 'Public Department',
  status,
  summaryMessage = '',
  trackUrl
}) => {
  try {
    if (!recipientEmail) return { success: true, mode: 'skipped_no_email' };

    const clientBase = process.env.CLIENT_URL || 'http://localhost:5173';
    const link = trackUrl || `${clientBase}/complaint/${complaintId}`;
    const transporter = createTransporter();
    const sender = getSenderAddress();

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Grievance Status Update - ${complaintId}</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background:#f1f5f9; padding:20px; color:#0f172a;">
  <div style="max-width:580px; margin:0 auto; background:#fff; border:1px solid #cbd5e1; border-radius:12px; overflow:hidden;">
    <div style="height:4px; background:linear-gradient(90deg,#ff671f 0%,#ffffff 50%,#046a38 100%);"></div>
    <div style="background:#0b2545; color:#fff; padding:20px 24px;">
      <div style="font-size:11px; color:#f59e0b; font-weight:700; text-transform:uppercase;">JanSahayata • Grievance Status Alert</div>
      <h1 style="margin:6px 0 0; font-size:19px;">${complaintId} — ${status}</h1>
    </div>
    <div style="padding:24px; line-height:1.6; font-size:13px; color:#334155;">
      <p style="margin-top:0;">Dear <strong>${recipientName}</strong>,</p>
      <p>Your grievance (<strong>${category}</strong>) handled by <strong>${departmentName}</strong> has been updated to <strong>${status}</strong>.</p>
      ${summaryMessage ? `<div style="background:#f8fafc; border-left:3px solid #1d4ed8; padding:12px 14px; border-radius:0 6px 6px 0; margin:16px 0; color:#1e293b;">${summaryMessage}</div>` : ''}
      ${status === 'Resolved' ? `<p style="color:#065f46; font-weight:600;">Please review the resolution proof and confirm or dispute it on the portal.</p>` : ''}
      <div style="text-align:center; margin:24px 0;">
        <a href="${link}" style="display:inline-block; background:#0b2545; color:#fff; text-decoration:none; padding:11px 26px; border-radius:6px; font-weight:700; font-size:13px;">Track Grievance Live</a>
      </div>
    </div>
  </div>
</body>
</html>`.trim();

    const mailOptions = {
      from: sender,
      to: recipientEmail,
      subject: `[JanSahayata] ${complaintId} is now ${status}`,
      text: `Dear ${recipientName},\n\nYour grievance ${complaintId} (${category}) with ${departmentName} is now "${status}".\n${summaryMessage ? `\nUpdate: ${summaryMessage}\n` : ''}\nTrack online: ${link}`,
      html: htmlContent
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    }
    console.log(`[EmailService - DEV PREVIEW (STATUS)] To: ${recipientEmail} | ${complaintId} -> ${status}`);
    return { success: true, mode: 'preview_mode' };
  } catch (error) {
    console.error('[sendComplaintStatusUpdateEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Official Report Dispatch Email with single or multiple file attachments
 */
export const sendReportDispatchEmail = async ({
  recipientEmail,
  senderName = 'Official',
  senderRole = 'ADMIN',
  subject = '',
  reportTitle = 'JanSahayata Report',
  periodLabel = 'All Time',
  recordCount = 0,
  note = '',
  summaryRows = [],
  csvContent = '',
  csvFilename = 'jansahayata-report.csv',
  attachments = []
}) => {
  try {
    const transporter = createTransporter();
    const sender = getSenderAddress();

    const esc = (v) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const finalAttachments = Array.isArray(attachments) && attachments.length > 0
      ? attachments
          .filter((a) => a && a.filename && typeof a.content === 'string')
          .map((a) => ({
            filename: String(a.filename).replace(/[^a-zA-Z0-9._-]/g, '_'),
            content: a.content,
            contentType: a.contentType || 'text/csv; charset=utf-8'
          }))
      : csvContent
      ? [{ filename: csvFilename, content: csvContent, contentType: 'text/csv; charset=utf-8' }]
      : [];

    const timestampLabel = new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    const finalSubject = subject && subject.trim()
      ? subject.trim()
      : `[JanSahayata Report] ${reportTitle} (${periodLabel}) — ${timestampLabel}`;

    const summaryHtml = Array.isArray(summaryRows) && summaryRows.length > 0
      ? `<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:12px;">
          ${summaryRows.map((r) => `
            <tr>
              <td style="padding:7px 10px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;font-weight:700;">${esc(r.label)}</td>
              <td style="padding:7px 10px;border:1px solid #e2e8f0;color:#0b2545;font-weight:800;">${esc(r.value)}</td>
            </tr>`).join('')}
        </table>`
      : '';

    const filesListHtml = finalAttachments.length > 0
      ? `<div style="margin-top:14px;padding:10px 14px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;font-size:12px;color:#065f46;">
          <strong>Attached Files (${finalAttachments.length}):</strong>
          <ul style="margin:6px 0 0;padding-left:18px;">
            ${finalAttachments.map((a) => `<li><code>${esc(a.filename)}</code></li>`).join('')}
          </ul>
        </div>`
      : '';

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>${esc(finalSubject)}</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:#f1f5f9;padding:20px;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">
    <div style="height:4px;background:linear-gradient(90deg,#ff671f 0%,#ffffff 50%,#046a38 100%);"></div>
    <div style="background:#0b2545;color:#fff;padding:20px 24px;">
      <div style="font-size:11px;color:#f59e0b;font-weight:700;text-transform:uppercase;">JanSahayata • Official Report Dispatch</div>
      <h1 style="margin:6px 0 0;font-size:18px;">${esc(reportTitle)}</h1>
      <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">Period: ${esc(periodLabel)} • Records: ${esc(recordCount)} • Dispatched: ${esc(timestampLabel)}</div>
    </div>
    <div style="padding:24px;line-height:1.6;font-size:13px;color:#334155;">
      <p style="margin-top:0;">Dispatched by <strong>${esc(senderName)}</strong> (${esc(senderRole)}).</p>
      ${note ? `<div style="background:#f8fafc;border-left:3px solid #0b2545;padding:10px 14px;border-radius:0 6px 6px 0;margin:14px 0;color:#1e293b;white-space:pre-line;">${esc(note)}</div>` : ''}
      ${summaryHtml}
      ${filesListHtml}
    </div>
  </div>
</body>
</html>`.trim();

    const mailOptions = {
      from: sender,
      to: recipientEmail,
      subject: finalSubject,
      text: `${reportTitle}\nPeriod: ${periodLabel}\nDispatched: ${timestampLabel}\nRecords: ${recordCount}\nDispatched by: ${senderName}\n${note ? `\nMessage:\n${note}\n` : ''}`,
      html: htmlContent,
      ...(finalAttachments.length > 0 ? { attachments: finalAttachments } : {})
    };

    const hasGmailConfig = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
    if (hasGmailConfig) {
      const info = await transporter.sendMail(mailOptions);
      return { success: true, mode: 'live_gmail', messageId: info.messageId };
    }

    console.log(`[EmailService - DEV PREVIEW (REPORT)] To: ${recipientEmail} | Subject: ${finalSubject} | Attachments: ${finalAttachments.length}`);
    return { success: true, mode: 'preview_mode' };
  } catch (error) {
    console.error('[sendReportDispatchEmail Error]', error.message);
    return { success: false, error: error.message };
  }
};



