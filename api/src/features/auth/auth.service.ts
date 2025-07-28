import { AppConfigService } from '@/core/config/config.service';
import { EmailService } from '@/infrastructure/email/email.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { magicLink, openAPI } from 'better-auth/plugins';

type BetterAuthInstance = ReturnType<typeof betterAuth>;

@Injectable()
export class AuthService {
  public auth: BetterAuthInstance;

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private configService: AppConfigService,
  ) {
    this.auth = betterAuth({
      appName: 'learnify_api',
      basePath: '/api/auth',
      secret: this.configService.get("BETTER_AUTH_SECRET"),
      trustedOrigins: this.getTrustedOrigins(),
      database: prismaAdapter(this.prisma, {
        provider: 'postgresql',
      }),
      socialProviders: {
        google: {
          clientId: this.configService.get('GOOGLE_CLIENT_ID'),
          clientSecret: this.configService.get('GOOGLE_CLIENT_SECRET'),
          redirectURI: this.configService.get('GOOGLE_CALLBACK_URL'),
          mapProfileToUser: (profile) => ({
            firstName: profile.given_name,
            lastName: profile.family_name,
          }),
        },
      },
      emailAndPassword: {
        enabled: true,
        autoSignIn: true,
        minPasswordLength: 8,
        maxPasswordLength: 24,
        requireEmailVerification: true,
        sendResetPassword: async ({ user, url }) => {
          await this.emailService.sendPasswordResetEmail({
            to: user.email,
            url,
            name: user.name,
          });
        },
      },
      emailVerification: {
        sendOnSignUp: true,
        autoSignInAfterVerification: true,
        sendVerificationEmail: async ({ user, url }) => {
          await this.emailService.sendVerificationEmail({
            to: user.email,
            url,
            name: user.name,
          });
        },
      },
      plugins: [
        openAPI(),
        magicLink({
          disableSignUp: true,
          sendMagicLink: async ({ email, url }) => {
            await this.emailService.sendMagicLinkEmail({
              to: email,
              url,
            });
          },
        }),
      ],
      advanced: {
        cookiePrefix: 'learnify',
        ...this.getCookieConfiguration(),
        generateId: () => crypto.randomUUID(),
      },
      session: {
        cookieCache: {
          enabled: true,
          maxAge: 5 * 60, // 5 minutes
        },
        // Add session update callback for real-time updates
        updateAge: 24 * 60 * 60, // 24 hours
        expiresIn: 60 * 60 * 24 * 7, // 7 days
      },
      account: {
        accountLinking: {
          enabled: true,
          trustedProviders: ['google'], // Specify trusted providers
        },
      },
      user: {
        additionalFields: {
          role: {
            type: 'string',
            required: false,
            defaultValue: UserRole.STUDENT,
            input: false,
          },
          isActive: {
            type: 'boolean',
            required: false,
            defaultValue: true,
            input: false,
          },
        },
      },
      rateLimit: {
        window: 60, // 1 minute
        max: 100, // 100 requests per minute
      },
    });
  }

  private getTrustedOrigins(): string[] {
    const nodeEnv = this.configService.get('NODE_ENV');
    if (nodeEnv === 'production') {
      const corsOrigins =
        this.configService.get('CORS_ORIGINS')?.split(',') || [];
      return corsOrigins;
    }
    return ['http://localhost:3002', 'http://localhost:3000'];
  }

  private getCookieConfiguration() {
    const isProduction = this.configService.get('NODE_ENV') === 'production';

    if (isProduction) {
      return {
        crossSubDomainCookies: {
          enabled: true,
          domain: '.learnify.io',
        },
        defaultCookieAttributes: {
          sameSite: 'lax' as const,
          secure: true,
          httpOnly: true,
        },
      };
    }

    return {
      defaultCookieAttributes: {
        sameSite: 'lax' as const,
        secure: false,
        httpOnly: true,
        path: '/',
      },
    };
  }
}
