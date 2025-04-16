import { VerifyEmail } from "../../api/src/infrastructure/email/templates/verify-email";


const EmapleVerificationEmail = () => (
  <VerifyEmail
    url="https://example.com/verify"
    name="John Doe"
  />
);

export default EmapleVerificationEmail;
