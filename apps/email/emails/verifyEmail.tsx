import { VerificationEmail } from "../../api/src/modules/email/templates/verification"; 

const EmapleVerificationEmail = () => (
  <VerificationEmail
    verificationUrl="https://example.com/verify"
    userName="John Doe"
  />
);

export default EmapleVerificationEmail;
