import { Injectable } from "@nestjs/common";
import { messages } from "../../common/helpers/messages";
import { RegisterDto } from "./dto/register.dto";
import { ConfigService } from "@nestjs/config";
import { UserService } from "../user/user.service";
import { getHashedUserIp } from "src/common/utils/getHasedIp";
import { TokenService } from "../token/token.service";
import { EmailService } from "../email/email.service";
import { 
    IpValidationException, 
    AccountLimitException, 
    EmailExistsException,
    EmailSendFailedException 
} from "../../common/exceptions/auth.exceptions";
import { PinoLogger } from "nestjs-pino";

@Injectable()
export class AuthService {
    constructor(
        private config: ConfigService,
        private userService: UserService,
        private tokenService: TokenService,
        private emailService: EmailService,
        private logger: PinoLogger
    ) {
        this.logger.setContext(AuthService.name);
    }

    async register(dto: RegisterDto, ip: string) {
        const hashedIp = await getHashedUserIp(ip);
        if (!hashedIp) {
            throw new IpValidationException();
        }
        
        const isProduction = this.config.get('NODE_ENV') === 'production';
        if (isProduction) {
            const registrationCount = await this.userService.countRegistrationsByIp(hashedIp);
            if (registrationCount >= 5) {
                throw new AccountLimitException();
            }
        }

        // Check if user exists
        const userExists = await this.userService.checkUserExists(dto.email);
        if (userExists) {
            throw new EmailExistsException();
        }

        // Create user with verification token
        const verificationToken = await this.userService.createUser({
            email: dto.email,
            password: dto.password,
            firstName: dto.name,
            lastName: dto.name,
            ip: hashedIp,
        });

        // Send verification email
        const emailResult = await this.emailService.sendVerificationEmail(
            verificationToken.email,
            verificationToken.token,
            dto.name
        );

        if (!emailResult.success) {
            // Cleanup the token if email sending fails
            await this.tokenService.deleteVerificationToken(verificationToken.id);
            throw new EmailSendFailedException();
        }

        return { success: messages.register.success.REGISTRATION_COMPLETE };
    }
}
