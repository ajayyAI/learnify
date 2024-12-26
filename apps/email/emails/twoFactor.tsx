import { TwoFactorEmail } from "../../api/src/infrastructure/email/templates/two-factor"; 

const TwoFactorEmailSample = () => (
  <TwoFactorEmail
    token="123456"
    userName="John Doe"
    productName="Learnify"
    expirationInMinutes={60}
    supportEmail="support@learnify.com"
  />
);

export default TwoFactorEmailSample;
