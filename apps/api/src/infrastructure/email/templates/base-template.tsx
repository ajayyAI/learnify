import {
  Container,
  Head,
  Html,
  Img,
  Link,
  Section,
  Text,
} from "@react-email/components";
// biome-ignore lint/style/noNamespaceImport: <explanation>
// biome-ignore lint/correctness/noUnusedImports: <explanation>
import * as React from "react";

interface BaseTemplateProps {
  children?: React.ReactNode;
  preview?: string;
}

const baseUrl = process.env.APP_URL || "https://learnify.io";

export const BaseTemplate = ({ children, preview }: BaseTemplateProps) => (
  <Html>
    <Head>{preview && <meta name="description" content={preview} />}</Head>
    <Section style={main}>
      <Container style={container}>
        <Section style={logoContainer}>
          <Img
            src={`${baseUrl}/logo.png`}
            height="45"
            width="45"
            alt="Learnify"
            style={logo}
          />
        </Section>

        <Section style={contentContainer}>{children}</Section>

        <Section style={footer}>
          <Text style={footerText}>
            {new Date().getFullYear()} Learnify. All rights reserved.
          </Text>
          <Text style={footerText}>
            <Link style={footerLink} href={`${baseUrl}/terms`}>
              Terms of Service
            </Link>
            {" • "}
            <Link style={footerLink} href={`${baseUrl}/privacy`}>
              Privacy Policy
            </Link>
          </Text>
        </Section>
      </Container>
    </Section>
  </Html>
);

const main = {
  backgroundColor: "#f8fafc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif',
  padding: "20px 0",
};

const container = {
  margin: "0 auto",
  maxWidth: "600px",
  borderRadius: "16px",
  overflow: "hidden",
  boxShadow:
    "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
  backgroundColor: "#ffffff",
  backgroundImage:
    "radial-gradient(circle at bottom right, rgba(110, 47, 220, 0.08), transparent 70%)",
};

const logoContainer = {
  padding: "24px 0",
  textAlign: "center" as const,
  borderBottom: "1px solid #e5e7eb",
  backgroundColor: "rgba(249, 250, 251, 0.8)",
};

const logo = {
  display: "block",
  margin: "0 auto",
};

const contentContainer = {
  padding: "32px 24px",
  backgroundColor: "rgba(255, 255, 255, 0.9)",
};

const footer = {
  marginTop: "10px",
  padding: "24px",
  borderTop: "1px solid #e5e7eb",
  backgroundColor: "rgba(249, 250, 251, 0.8)",
  borderBottomLeftRadius: "16px",
  borderBottomRightRadius: "16px",
};

const footerText = {
  fontSize: "14px",
  color: "#6b7280",
  textAlign: "center" as const,
  margin: "8px 0",
};

const footerLink = {
  color: "#6e2fdc",
  textDecoration: "none",
};

export default BaseTemplate;
