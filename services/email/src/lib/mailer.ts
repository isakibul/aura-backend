import { SMTP_HOST, SMTP_PASS, SMTP_PORT, SMTP_SECURE, SMTP_USER } from "@/config";
import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  ...(SMTP_USER && SMTP_PASS
    ? {
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      }
    : {}),
});

export const verifyMailer = async () => {
  await transporter.verify();
};

export const closeMailer = () => {
  transporter.close();
};
