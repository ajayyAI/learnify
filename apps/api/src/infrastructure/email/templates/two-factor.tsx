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

// Common style constants
const primaryColor = "#7F3DFF"; // Violet accent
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

const codeContainer: CSSProperties = {
  backgroundColor: "#f8f8f8",
  borderRadius: "8px",
  margin: "16px 0",
  padding: "16px",
};

const codeText: CSSProperties = {
  color: primaryColor,
  fontFamily: "monospace",
  fontSize: "32px",
  fontWeight: "bold",
  letterSpacing: "4px",
  textAlign: "center",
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

export interface TwoFactorEmailProps {
  token: string;
  userName?: string;
  productName?: string;
  expirationInMinutes?: number;
  supportEmail?: string;
}

export const TwoFactorEmail: FC<TwoFactorEmailProps> = ({
  token,
  userName = "User",
  _productName = "Learnify",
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
          <Heading style={heading}>Two-Factor Authentication</Heading>
          <div style={contentWrapper}>
            <Text style={text}>Hi {sanitizedUserName},</Text>
            <Text style={text}>
              To complete your login, please enter the following verification
              code:
            </Text>
            <div style={codeContainer}>
              <Text style={codeText}>{token}</Text>
            </div>
            <Text style={text}>
              This code will expire in {expirationInMinutes} minute
              {expirationInMinutes !== 1 ? "s" : ""}.
            </Text>
            <Text style={disclaimerText}>
              If you didn't request this code, please ignore this email or
              contact our support team immediately as your account may be at
              risk.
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

export default TwoFactorEmail;
