// Application-wide constants and enums

export enum Environment {
  DEVELOPMENT = 'development',
  STAGING = 'staging',
  PRODUCTION = 'production',
}

export const APP_CONSTANTS = {
  APP_NAME: 'Learnify',
  DEFAULT_LANGUAGE: 'en',
  DEFAULT_PAGE_SIZE: 10,
} as const;
