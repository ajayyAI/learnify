import { PasswordResetEmail } from "../../api/src/infrastructure/email/templates/password-reset"; 

const PasswordResetEmailSample = () => (
  <PasswordResetEmail
    resetUrl="https://learnify.com/reset-password/sample-token"
    userName="John Doe"
    expirationInMinutes={60}
  />
);

export default PasswordResetEmailSample;
