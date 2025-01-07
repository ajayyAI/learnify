import { Asset } from "@prisma/client";

export interface AwsConfig {
  region: string;
  bucketName: string;
  cloudFrontUrl: string;
  cloudFrontKeyPairId: string;
  cloudFrontPrivateKey: string;
  accessKeyId: string;
  secretAccessKey: string;
  maxUploadSize: {
    video: number;
    image: number;
  };
}

export interface SignedUrlOptions {
  fileName: string;
  contentType: string;
  fileSize: number;
  fileType: "VIDEO" | "IMAGE";
  metadata?: Record<string, string>;
}

export interface SignedUrlResponse {
  url: string;
  assetId: string;
}

export interface IAwsService {
  generateS3UploadUrl(options: SignedUrlOptions): Promise<SignedUrlResponse>;
  getAssetUrl(assetId: string, expiresIn?: number): Promise<string>;
  deleteAsset(assetId: string): Promise<void>;
  verifyUpload(assetId: string): Promise<Asset>;
}
