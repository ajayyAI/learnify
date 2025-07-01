import { MUX_EVENTS } from '../types/mux-events.enum';

// List of Mux webhook events that are tied to a single asset and therefore require an assetId in the passthrough field.
export const ASSET_RELATED_EVENTS: ReadonlySet<string> = new Set<string>([
  // Asset lifecycle events
  MUX_EVENTS.ASSET_CREATED,
  MUX_EVENTS.ASSET_READY,
  MUX_EVENTS.ASSET_ERRORED,
  MUX_EVENTS.ASSET_UPDATED,
  MUX_EVENTS.ASSET_DELETED,

  // Asset processing events
  MUX_EVENTS.ASSET_STATIC_RENDITIONS_READY,
  MUX_EVENTS.ASSET_STATIC_RENDITIONS_PREPARING,
  MUX_EVENTS.ASSET_STATIC_RENDITIONS_DELETED,
  MUX_EVENTS.ASSET_STATIC_RENDITIONS_ERRORED,
  MUX_EVENTS.ASSET_MASTER_READY,
  MUX_EVENTS.ASSET_MASTER_PREPARING,
  MUX_EVENTS.ASSET_MASTER_DELETED,
  MUX_EVENTS.ASSET_MASTER_ERRORED,

  // Live stream to asset events
  MUX_EVENTS.ASSET_LIVE_STREAM_COMPLETED,

  // Direct upload events bound to a single asset
  MUX_EVENTS.UPLOAD_ASSET_CREATED,
  MUX_EVENTS.UPLOAD_CANCELLED,
  MUX_EVENTS.UPLOAD_ERRORED,
]);

/**
 * Determine whether a given Mux webhook event type should contain an assetId.
 *
 * @param eventType - The event type received from the webhook payload
 * @returns `true` if the event is in the list of asset-related events, `false` otherwise
 */
export function eventRequiresAssetId(eventType: string): boolean {
  return ASSET_RELATED_EVENTS.has(eventType);
}
