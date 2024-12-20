export interface AwsConfig {
  region: string;
  bucketName: string;
  cloudFrontUrl: string;
  cloudFrontKeyPairId: string;
  cloudFrontPrivateKey: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export interface SignedUrlOptions {
  key: string;
  contentType: string;
  expiresIn?: number;
  isPublic?: boolean;
}

export interface IAwsService {
  generateUploadUrl(options: SignedUrlOptions): Promise<string>;
  generateDownloadUrl(key: string, expiresIn?: number): Promise<string>;
  generateCloudFrontUrl(key: string, expiresIn?: number): Promise<string>;
  getPublicUrl(key: string): string;
  isServiceHealthy(): Promise<boolean>;
}
