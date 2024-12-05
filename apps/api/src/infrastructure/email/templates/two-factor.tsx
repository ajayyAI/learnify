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
  productName = "Learnify",
  expirationInMinutes = 60,
  supportEmail = "support@learnify.com",
}) => {
  // Validate input to prevent potential XSS
  const sanitizedUserName = userName
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const previewText = `Your ${productName} verification code`;

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1 as CSSProperties}>
            Two-Factor Authentication
          </Heading>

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
  padding: "20px",
};

const contentWrapper: CSSProperties = {
  padding: "20px",
};

const h1: CSSProperties = {
  color: "#1a1a1a",
  fontSize: "24px",
  fontWeight: "600",
  lineHeight: "32px",
  margin: "0 0 20px",
  padding: "0",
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
  margin: "24px 0",
  padding: "16px",
  textAlign: "center",
};

const codeText: CSSProperties = {
  color: "#f97316", // orange-500
  fontSize: "32px",
  fontFamily: "monospace",
  fontWeight: "bold",
  letterSpacing: "4px",
  margin: "0",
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
  color: "#f97316", // orange-500
  textDecoration: "none",
};
