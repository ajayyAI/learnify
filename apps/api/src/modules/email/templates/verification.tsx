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
          <Heading style={h1 as CSSProperties}>
            Verify Your Email Address
          </Heading>

          <div style={contentWrapper}>
            <Text style={text}>Hi {sanitizedUserName},</Text>

            <Text style={text}>
              Welcome to {productName}! To complete your registration and secure
              your account, please verify your email address by clicking the
              button below:
            </Text>

            <div style={buttonContainer}>
              <Link
                href={verificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={button}
              >
                Verify Email Address
              </Link>
            </div>

            <Text style={{ ...text, marginTop: "16px", marginBottom: "16px" }}>
              If the button doesn't work, copy and paste this URL into your
              browser:
            </Text>

            <Text
              style={{
                ...urlText,
                wordBreak: "break-all",
                backgroundColor: "#f4f4f4",
                padding: "10px",
                borderRadius: "4px",
              }}
            >
              {verificationUrl}
            </Text>

            <Text style={disclaimerText}>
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

          <footer style={footerStyle}>
            <Text style={footerText}>
              &copy; {new Date().getFullYear()} {productName}. All rights
              reserved.
            </Text>
          </footer>
        </Container>
      </Body>
    </Html>
  );
};

const main: CSSProperties = {
  backgroundColor: "#f4f4f7",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
  WebkitTextSizeAdjust: "100%",
  msTextSizeAdjust: "100%",
};

const container: CSSProperties = {
  margin: "0 auto",
  padding: "20px",
  maxWidth: "600px",
  backgroundColor: "#ffffff",
  border: "1px solid #e0e0e0",
  borderRadius: "8px",
  boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
};

const contentWrapper: CSSProperties = {
  padding: "20px",
};

const h1: CSSProperties = {
  color: "#1a73e8", // Professional blue
  fontSize: "24px",
  fontWeight: "600",
  textAlign: "center",
  marginBottom: "20px",
  paddingBottom: "10px",
  borderBottom: "2px solid #1a73e8",
};

const text: CSSProperties = {
  color: "#333333",
  fontSize: "16px",
  lineHeight: "1.5",
  margin: "12px 0",
};

const buttonContainer: CSSProperties = {
  display: "flex",
  justifyContent: "center",
  marginTop: "20px",
  marginBottom: "20px",
};

const button: CSSProperties = {
  backgroundColor: "#1a73e8", // Professional blue
  color: "#ffffff",
  padding: "12px 24px",
  borderRadius: "4px",
  textDecoration: "none",
  display: "inline-block",
  textAlign: "center",
  fontWeight: "600",
  transition: "background-color 0.3s ease",
};

const urlText: CSSProperties = {
  color: "#555555",
  fontSize: "14px",
  fontFamily: "monospace",
  margin: "12px 0",
};

const disclaimerText: CSSProperties = {
  ...text,
  color: "#666666",
  fontSize: "14px",
  marginTop: "20px",
  borderTop: "1px solid #e0e0e0",
  paddingTop: "15px",
};

const supportText: CSSProperties = {
  ...text,
  color: "#666666",
  fontSize: "14px",
  textAlign: "center",
};

const supportLink: CSSProperties = {
  color: "#1a73e8",
  textDecoration: "underline",
};

const footerStyle: CSSProperties = {
  textAlign: "center",
  padding: "10px",
  borderTop: "1px solid #e0e0e0",
};

const footerText: CSSProperties = {
  color: "#888888",
  fontSize: "12px",
};

export default VerificationEmail;
