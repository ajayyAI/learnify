import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Text,
} from "@react-email/components";
import { CSSProperties, FC } from "react";

// biome-ignore lint/correctness/noUnusedImports: <explanation>
// biome-ignore lint/style/noNamespaceImport: <explanation>
import * as React from "react";

// Common style constants for a modern, production-ready design
const primaryColor = "#7F3DFF"; // Violet accent
const secondaryColor = "#9B5DE5"; // Complementary violet shade
const mainBackground = "linear-gradient(180deg, #ffffff, #f0edff)";
const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const main: CSSProperties = {
  background: mainBackground,
  fontFamily,
  padding: "40px 0",
};

const container: CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
  margin: "0 auto",
  maxWidth: "600px",
  padding: "40px",
};

const heading: CSSProperties = {
  color: "#1a1a1a",
  fontSize: "24px",
  fontWeight: 600,
  lineHeight: "32px",
  margin: "0 0 20px",
  textAlign: "center",
};

const text: CSSProperties = {
  color: "#4a4a4a",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "16px 0",
};

const buttonWrapper: CSSProperties = {
  textAlign: "center",
  margin: "32px 0",
};

const button: CSSProperties = {
  background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`,
  borderRadius: "8px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: 600,
  padding: "12px 24px",
  textDecoration: "none",
  transition: "background 0.2s ease-in-out",
};

const codeContainer: CSSProperties = {
  backgroundColor: "#f8f8f8",
  borderRadius: "8px",
  margin: "16px 0",
  padding: "16px",
};

const codeText: CSSProperties = {
  color: primaryColor,
  fontFamily: "monospace",
  fontSize: "14px",
  margin: "0",
  wordBreak: "break-all",
};

const disclaimerText: CSSProperties = {
  color: "#666666",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "24px 0",
};

const supportText: CSSProperties = {
  color: "#666666",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "24px 0 0",
};

const supportLink: CSSProperties = {
  color: primaryColor,
  textDecoration: "none",
};

const contentWrapper: CSSProperties = {
  margin: "24px 0",
};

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
  // Sanitize user input to prevent XSS
  const sanitizedUserName = userName
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Reset Your Password</Heading>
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

export default PasswordResetEmail;
