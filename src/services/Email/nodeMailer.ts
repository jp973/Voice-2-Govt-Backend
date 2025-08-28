import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import handlebars from "handlebars";
import { config } from "../../config/config";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: config.EMAIL_USER,
    pass: config.EMAIL_PASS,
  },
});

//  1. OTP Email
export const sendOtpEmail = async (to: string, otp: string) => {
  const mailOptions = {
    from: config.EMAIL_USER!,
    to,
    subject: "Your OTP for Login",
    html: `
      <p>Hello,</p>
      <p>Your OTP for login to Voice 2 Govt is:</p>
      <h2>${otp}</h2>
      <p>This OTP will expire in 10 minutes.</p>
      <br />
      <p>If you did not request this, please ignore this email.</p>
    `,
  };
  await transporter.sendMail(mailOptions);
};

//  2. Inactive User Email
export const sendInactiveUserEmail = async (
  to: string,
  name: string,
  isFollowUp: boolean = false
) => {
  const templateFile = "inactiveReminder.html";

  const htmlTemplatePath = path.join(
    __dirname,
    `../../templates/emails/${templateFile}`
  );
  const templateSource = fs.readFileSync(htmlTemplatePath, "utf-8");
  const compiledTemplate = handlebars.compile(templateSource);

  const htmlContent = compiledTemplate({ name });

  const mailOptions = {
    from: `"Team Support" <${config.EMAIL_USER!}>`,
    to,
    subject: isFollowUp ? "Still Missing You!" : "We Miss You!",
    html: htmlContent,
  };

  await transporter.sendMail(mailOptions);
};
