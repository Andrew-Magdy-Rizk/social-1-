import nodemailer from 'nodemailer'; import { env } from '../../config/env.js';
export class MailerService {
  private readonly transporter = env.SMTP_HOST ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT ?? 587, secure: false, auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined }) : null;
  async sendLink(to: string, subject: string, url: string) { if (!this.transporter) { if (env.NODE_ENV !== 'production') { console.info(`Local mail mock for ${to}: ${url}`); return; } throw new Error('SMTP is not configured'); } await this.transporter.sendMail({ from: env.SMTP_FROM, to, subject, text: url }); }
}
