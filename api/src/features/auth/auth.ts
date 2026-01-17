import { Logger } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { magicLink, openAPI } from 'better-auth/plugins';
import { emailHelper } from './email-helper';

// Create a Prisma client instance for Better Auth
const prisma = new PrismaClient();

// Create logger for Better Auth
const logger = new Logger('BetterAuth');

// Type for Better Auth error
interface BetterAuthError {
  message: string;
  code?: string;
  status?: number;
}

// Environment variables helper
const getEnvVar = (key: string, fallback?: string): string => {
  const value = process.env[key];
  if (!value && !fallback) {
    throw new Error(`Environment variable ${key} is required`);
  }
  return value || (fallback as string);
};

const isProd = () => process.env.NODE_ENV === 'production';
const isDev = () => process.env.NODE_ENV === 'development';

const getTrustedOrigins = (): string[] => {
  if (isProd()) {
    const corsOrigins = getEnvVar('CORS_ORIGINS', '')?.split(',') || [];
    // Ensure we include the main domains
    const defaultProdOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      process.env.FRONTEND_URL || 'http://localhost:3000',
      process.env.FRONTEND_URL || 'http://localhost:3000',
    ];
    return [...new Set([...corsOrigins, ...defaultProdOrigins])];
  }
  return [
    'http://localhost:3002',
    'http://localhost:3001',
    'http://localhost:3000',
  ];
};

const getCookieConfiguration = () => {
  if (isProd()) {
    return {
      crossSubDomainCookies: {
        enabled: true,
        domain: 'localhost',
      },
      defaultCookieAttributes: {
        sameSite: 'none' as const, // Required for cross-domain
        secure: true,
        httpOnly: true,
      },
    };
  }

  return {
    crossSubDomainCookies: {
      enabled: false,
    },
    defaultCookieAttributes: {
      sameSite: 'lax' as const, // Safe for localhost
      secure: false, // Allow HTTP in development
      httpOnly: true,
    },
  };
};

const getBaseURL = () => {
  if (isProd()) {
    return getEnvVar('BACKEND_URL') || process.env.BACKEND_URL || 'http://localhost:8000';
  }
  return 'http://localhost:3001';
};

export const auth: ReturnType<typeof betterAuth> = betterAuth({
  appName: 'learnify_api',
  baseURL: getBaseURL(),
  secret: getEnvVar('BETTER_AUTH_SECRET'),
  basePath: '/api/auth',
  trustedOrigins: getTrustedOrigins(),
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  socialProviders: {
    google: {
      clientId: getEnvVar('GOOGLE_CLIENT_ID'),
      clientSecret: getEnvVar('GOOGLE_CLIENT_SECRET'),
      redirectURI: getEnvVar('GOOGLE_CALLBACK_URL'),
      mapProfileToUser: (profile) => ({
        firstName: profile.given_name,
        lastName: profile.family_name,
      }),
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 24,
    requireEmailVerification: true,
    autoSignIn: false,
    sendResetPassword: async ({ user, url }) => {
      await emailHelper.sendPasswordResetEmail({
        to: user.email,
        url,
        name: user.name,
      });
    },
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24, // 24 hours
    sendVerificationEmail: async ({ user, url }) => {
      await emailHelper.sendVerificationEmail({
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
      expiresIn: 60 * 10, // 10 minutes
      sendMagicLink: async ({ email, url }) => {
        await emailHelper.sendMagicLinkEmail({
          to: email,
          url,
        });
      },
    }),
  ],
  advanced: {
    cookiePrefix: 'learnify',
    ipAddress: {
      ipAddressHeaders: ['x-forwarded-for', 'cf-connecting-ip', 'x-real-ip'],
      disableIpTracking: false,
    },
    useSecureCookies: isProd(),
    disableCSRFCheck: false,
    ...getCookieConfiguration(),
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 24 * 60 * 60, // rotate token daily
    cookieCache: {
      enabled: true,
      maxAge: 300, // 5 minutes
    },
    storeSessionInDatabase: true,
  },
  account: {
    accountLinking: {
      enabled: true,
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
  onAPIError: {
    throw: isDev(),
    onError: (error) => {
      // Log authentication errors for monitoring
      const authError = error as BetterAuthError;
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      logger.error('Better Auth Error', {
        error: errorMessage,
        code: authError.code,
        status: authError.status,
        timestamp: new Date().toISOString(),
      });
    },
    errorURL: '/error',
  },
});

// Export the type for use in other files
export type Auth = typeof auth;
