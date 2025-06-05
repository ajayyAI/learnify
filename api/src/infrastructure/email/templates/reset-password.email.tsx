import { Button, Heading, Hr, Section, Text } from '@react-email/components';
// biome-ignore lint/style/noNamespaceImport: <explanation>
// biome-ignore lint/correctness/noUnusedImports: <explanation>
import React from 'react';
import { BaseTemplate } from './base-template.email';

interface ResetPasswordProps {
  url: string;
  name?: string;
}

export const ResetPassword = ({ url, name = '' }: ResetPasswordProps) => {
  const greeting = name ? `Hi ${name},` : 'Hi there,';

  return (
    <BaseTemplate preview="Reset your Learnify password">
      <Heading style={heading}>Reset Your Password</Heading>

      <Text style={text}>{greeting}</Text>
      <Text style={text}>
        We received a request to reset your password for your Learnify account.
        Click the button below to set a new password:
      </Text>
      <Section style={buttonContainer}>
        <Button style={button} href={url}>
          Reset Password
        </Button>
      </Section>
      <Text style={text}>
        If you didn't request a password reset, you can safely ignore this
        email. Your password will remain unchanged.
      </Text>

      <Hr style={divider} />

      <Text style={helpText}>
        If you're having trouble with the button above, copy and paste the URL
        below into your web browser:
      </Text>
      <Text style={codeBox}>{url}</Text>
      <Text style={securityNote}>
        This link will expire in 1 hour for security reasons.
      </Text>
    </BaseTemplate>
  );
};

const heading = {
  fontSize: '24px',
  fontWeight: '700',
  lineHeight: '1.3',
  color: '#111827',
  textAlign: 'center' as const,
  margin: '16px 0 24px',
};

const text = {
  margin: '12px 0',
  color: '#374151',
  fontSize: '16px',
  lineHeight: '24px',
};

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '32px 0',
};

const button = {
  backgroundColor: '#6e2fdc',
  backgroundImage: 'linear-gradient(to right, #6e2fdc, #af5bf7)',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '700',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  width: 'auto',
  padding: '12px 24px',
  boxShadow: '0 2px 4px rgba(110, 47, 220, 0.1)',
};

const divider = {
  borderTop: '1px solid #e5e7eb',
  margin: '32px 0 16px',
};

const helpText = {
  fontSize: '14px',
  lineHeight: '24px',
  color: '#6b7280',
  margin: '0 0 8px',
};

const codeBox = {
  margin: '0 0 16px',
  background: 'rgba(110, 47, 220, 0.05)',
  padding: '12px 16px',
  borderRadius: '8px',
  color: '#374151',
  fontSize: '14px',
  fontFamily: 'monospace',
  wordBreak: 'break-all' as const,
  overflowWrap: 'break-word' as const,
  whiteSpace: 'pre-wrap' as const,
  border: '1px solid rgba(110, 47, 220, 0.1)',
};

const securityNote = {
  fontSize: '14px',
  color: '#6b7280',
  fontStyle: 'italic',
  margin: '0 0 32px',
};

export default ResetPassword;
