import { AssetStatus } from "@prisma/client";

/** Raw status values returned by Mux API */
export type MuxRawStatus = "preparing" | "ready" | "errored";

export interface CreateAssetOptions {
  url: string;
  /** @internal Used internally to set Mux playback policy. Use isPublic in CreateVideoAssetDto instead. */
  isPublic?: boolean;
  quality?: "basic" | "premium" | "plus";
}

export interface MuxTokenResponse {
  token: string;
  exp: number;
}

export interface MuxTokens {
  playback: MuxTokenResponse;
  thumbnail: MuxTokenResponse;
}

export interface CreateAssetResponse {
  assetId: string;
  status: AssetStatus;
  playbackId: string;
  thumbnailUrl: string;
  tokens: MuxTokens | null;
}
