import nodemailer from "nodemailer";
import { SMTP_HOST, SMTP_PASS, SMTP_PORT, SMTP_SECURE, SMTP_USER } from "@/config";

export const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  ...(SMTP_USER || SMTP_PASS
    ? {
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      }
    : {}),
});

export const closeMailer = () => {
  transporter.close();
};
