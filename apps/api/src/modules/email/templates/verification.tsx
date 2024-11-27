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

export interface VerificationEmailProps {
  verificationUrl: string;
  userName?: string;
  productName?: string;
  expirationInMinutes?: number;
  supportEmail?: string;
}

export const VerificationEmail: FC<VerificationEmailProps> = ({
  verificationUrl,
  userName = "User",
  productName = "Learnify",
  expirationInMinutes = 60,
  supportEmail = "support@learnify.com",
}) => {
  // Validate input to prevent potential XSS
  const sanitizedUserName = userName
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const previewText = `Verify your email address for ${productName}`;

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1 as CSSProperties}>Verify Your Email</Heading>

          <div style={contentWrapper}>
            <Text style={text}>Hi {sanitizedUserName},</Text>

            <Text style={text}>
              Welcome to {productName}! To complete your registration, please
              verify your email address by clicking the button below:
            </Text>

            <div style={buttonWrapper}>
              <Link href={verificationUrl} target="_blank" style={button}>
                Verify Email Address
              </Link>
            </div>

            <Text style={text}>
              If the button doesn't work, copy and paste this URL into your
              browser:
            </Text>

            <div style={codeContainer}>
              <Text style={codeText}>{verificationUrl}</Text>
            </div>

            <Text style={text}>
              This verification link will expire in {expirationInMinutes} minute
              {expirationInMinutes !== 1 ? "s" : ""}. If you didn't create an
              account with {productName}, please ignore this email or contact
              our support team.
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

const buttonWrapper: CSSProperties = {
  textAlign: "center",
  margin: "32px 0",
};

const button: CSSProperties = {
  backgroundColor: "#f97316",
  borderRadius: "4px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: "bold",
  lineHeight: "1",
  padding: "12px 24px",
  textDecoration: "none",
  textAlign: "center",
  WebkitTextDecoration: "none",
};

const codeContainer: CSSProperties = {
  backgroundColor: "#f8f8f8",
  borderRadius: "4px",
  margin: "16px 0",
  padding: "16px",
};

const codeText: CSSProperties = {
  color: "#f97316",
  display: "block",
  fontFamily: "monospace",
  fontSize: "14px",
  margin: "0",
  wordBreak: "break-all",
};

const supportText: CSSProperties = {
  color: "#666666",
  fontSize: "14px",
  lineHeight: "24px",
  margin: "48px 0 0",
  textAlign: "center",
};

const supportLink: CSSProperties = {
  color: "#f97316",
  textDecoration: "underline",
};
