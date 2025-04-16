import { ResetPassword } from "../../api/src/infrastructure/email/templates/reset-password";

const PasswordResetEmailSample = () => (
  <ResetPassword
   url="https://learnify.com/reset-password/sample-token" name="Steve"
  /> 
);

export default PasswordResetEmailSample;
