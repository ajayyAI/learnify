import { Injectable, UnauthorizedException } from "@nestjs/common";
import { messages } from "../../common/helpers/messages";
import { RegistrationErrorType } from "../../common/helpers/errors";
import { PrismaClientInitializationError, PrismaClientKnownRequestError } from "@prisma/client/runtime/library";
import { RegisterDto } from "./dto/register.dto";
import { ConfigService } from "@nestjs/config";
import { UserService } from "../user/user.service";
import { getHashedUserIp } from "src/common/utils/getHasedIp";
import { TokenService } from "../token/token.service";
import { EmailService } from "../email/email.service";

@Injectable()
export class AuthService {
    constructor(
        private config: ConfigService,
        private userService: UserService,
        private tokenService: TokenService,
        private emailService: EmailService,
    ) {}

    async register(dto: RegisterDto, ip: string) {
        try {
            const hashedIp = await getHashedUserIp(ip);
            if (!hashedIp) {
                throw new UnauthorizedException(RegistrationErrorType.IpValidation);
            }
            
            const isProduction = this.config.get('NODE_ENV') === 'production';
            if (isProduction) {
                // Check IP registration count
                const registrationCount = await this.userService.countRegistrationsByIp(hashedIp);
             
                if (registrationCount >= 5)
                    throw new UnauthorizedException(RegistrationErrorType.AccountLimit);
            }

            // Check if user exists
            const userExists = await this.userService.checkUserExists(dto.email);
            if (userExists) {
                throw new UnauthorizedException(RegistrationErrorType.EmailExists);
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
                await this.tokenService.deleteVerificationToken(verificationToken.id);
                return { success: messages.register.success.ACC_CREATED_EMAIL_SEND_FAILED };
            }

            return { success: messages.register.success.REGISTRATION_COMPLETE };

        } catch (error) {
           if (error instanceof UnauthorizedException) {
            switch (error.message) {
                case RegistrationErrorType.IpValidation:
                return { error: messages.register.errors.IP_VALIDATION_FAILED };
                case RegistrationErrorType.AccountLimit:
                return { error: messages.register.errors.ACCOUNT_LIMIT };
                case RegistrationErrorType.EmailExists:
                return { error: messages.register.errors.EMAIL_EXISTS };
                default:
                return { error: messages.generic.errors.GENERIC_ERROR };
                }
            }

            if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
            return { error: messages.register.errors.EMAIL_EXISTS };
            }

            if (error instanceof PrismaClientInitializationError) {
            console.error('Database connection error:', error);
            return { error: messages.generic.errors.DB_CONNECTION_ERROR };
            }
    
            console.error('Unknown registration error:', error);
            return { error: messages.generic.errors.GENERIC_ERROR };
        }
    }
}
