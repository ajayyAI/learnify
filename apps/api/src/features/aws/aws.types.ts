export interface AwsConfig {
  region: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
  cloudFrontUrl: string;
  cloudFrontKeyPairId: string;
  cloudFrontPrivateKey: string;
  maxUploadSize: {
    video: number;
    image: number;
  };
}

export interface SignedUrlOptions {
  contentType: string;
  fileSize: number;
  fileType: string;
  fileName: string;
  metadata?: Record<string, string>;
}

export interface SignedUrlResponse {
  url: string;
  assetId: string;
}

export interface IAwsService {
  generateUploadUrl(options: SignedUrlOptions): Promise<SignedUrlResponse>;
  getAssetUrl(assetId: string, expiresIn?: number): Promise<string>;
  verifyUpload(assetId: string): Promise<any>;
  deleteAsset(assetId: string): Promise<void>;
}
