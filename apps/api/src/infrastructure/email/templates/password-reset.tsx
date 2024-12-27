import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from "@react-email/components";

// biome-ignore lint/correctness/noUnusedImports: <explanation>
// biome-ignore lint/style/noNamespaceImport: <explanation>
import * as React from "react";

import { FC } from "react";
import { CSSProperties } from "react";

export interface PasswordResetEmailProps {
  resetUrl: string;
  userName?: string;
  productName?: string;
  expirationInMinutes?: number;
  supportEmail?: string;
}

export const PasswordResetEmail: FC<PasswordResetEmailProps> = ({
  resetUrl,
  userName = "User",
  productName = "Learnify",
  expirationInMinutes = 60,
  supportEmail = "support@learnify.com",
}) => {
  // Validate input to prevent potential XSS
  const sanitizedUserName = userName
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const previewText = `Reset your ${productName} password`;

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview> {previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1 as CSSProperties}>Reset Your Password</Heading>

          <div style={contentWrapper}>
            <Text style={text}>Hi {sanitizedUserName},</Text>

            <Text style={text}>
              You recently requested to reset your password for your{" "}
              {productName} account. Click the button below to proceed:
            </Text>

            <div style={buttonWrapper}>
              <Link href={resetUrl} target="_blank" style={button}>
                Reset Password
              </Link>
            </div>

            <Text style={text}>
              If the button doesn't work, copy and paste this URL into your
              browser:
            </Text>

            <div style={codeContainer}>
              <Text style={codeText}>{resetUrl}</Text>
            </div>

            <Text style={text}>
              This password reset link will expire in {expirationInMinutes}{" "}
              minute
              {expirationInMinutes !== 1 ? "s" : ""}.
            </Text>

            <Text style={disclaimerText}>
              If you didn't request this password reset, please ignore this
              email or contact our support team immediately as your account may
              be at risk.
            </Text>

            <Text style={supportText}>
              Need help? Contact our support at{" "}
              <Link href={`mailto:${supportEmail}`} style={supportLink}>
                {supportEmail}
              </Link>
            </Text>
          </div>
        </Container>
      </Body>
    </Html>
  );
};

const main: CSSProperties = {
  backgroundColor: "#f4f4f7",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
  padding: "20px 0",
};

const container: CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
  margin: "0 auto",
  maxWidth: "600px",
  padding: "40px",
};

const contentWrapper: CSSProperties = {
  margin: "24px 0",
};

const h1: CSSProperties = {
  color: "#1f2937",
  fontSize: "24px",
  fontWeight: "600",
  lineHeight: "24px",
  margin: "0 0 24px",
  textAlign: "center",
};

const text: CSSProperties = {
  color: "#374151",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "16px 0",
};

const buttonWrapper: CSSProperties = {
  textAlign: "center",
  margin: "32px 0",
};

const button: CSSProperties = {
  backgroundColor: "#4F46E5",
  borderRadius: "6px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: "600",
  padding: "12px 24px",
  textDecoration: "none",
  textTransform: "none",
  transition: "background-color 0.2s",
};

const codeContainer: CSSProperties = {
  background: "#f3f4f6",
  borderRadius: "4px",
  margin: "16px 0",
  padding: "16px",
};

const codeText: CSSProperties = {
  color: "#374151",
  display: "block",
  fontFamily: "monospace",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "0",
  wordBreak: "break-all",
};

const disclaimerText: CSSProperties = {
  color: "#6b7280",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "24px 0",
};

const supportText: CSSProperties = {
  color: "#6b7280",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "24px 0 0",
};

const supportLink: CSSProperties = {
  color: "#4F46E5",
  textDecoration: "none",
};

export default PasswordResetEmail;
