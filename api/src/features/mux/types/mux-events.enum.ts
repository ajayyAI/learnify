/**
 * Enum representing all possible Mux webhook event types.
 * These events are used to track the lifecycle of assets, uploads, and streams.
 * @see https://www.mux.com/docs/core/listen-for-webhooks
 */
export enum MUX_EVENTS {
  // Asset Events
  ASSET_CREATED = 'video.asset.created',
  ASSET_READY = 'video.asset.ready',
  ASSET_ERRORED = 'video.asset.errored',
  ASSET_UPDATED = 'video.asset.updated',
  ASSET_DELETED = 'video.asset.deleted',
  ASSET_LIVE_STREAM_COMPLETED = 'video.asset.live_stream_completed',
  ASSET_STATIC_RENDITIONS_READY = 'video.asset.static_renditions.ready',
  ASSET_STATIC_RENDITIONS_PREPARING = 'video.asset.static_renditions.preparing',
  ASSET_STATIC_RENDITIONS_DELETED = 'video.asset.static_renditions.deleted',
  ASSET_STATIC_RENDITIONS_ERRORED = 'video.asset.static_renditions.errored',
  ASSET_MASTER_READY = 'video.asset.master.ready',
  ASSET_MASTER_PREPARING = 'video.asset.master.preparing',
  ASSET_MASTER_DELETED = 'video.asset.master.deleted',
  ASSET_MASTER_ERRORED = 'video.asset.master.errored',
  ASSET_TRACK_CREATED = 'video.asset.track.created',
  ASSET_TRACK_READY = 'video.asset.track.ready',
  ASSET_TRACK_ERRORED = 'video.asset.track.errored',
  ASSET_TRACK_DELETED = 'video.asset.track.deleted',
  ASSET_WARNING = 'video.asset.warning',

  // Upload Events
  UPLOAD_ASSET_CREATED = 'video.upload.asset_created',
  UPLOAD_CANCELLED = 'video.upload.cancelled',
  UPLOAD_CREATED = 'video.upload.created',
  UPLOAD_ERRORED = 'video.upload.errored',

  // Live Stream Events
  LIVE_STREAM_CREATED = 'video.live_stream.created',
  LIVE_STREAM_CONNECTED = 'video.live_stream.connected',
  LIVE_STREAM_RECORDING = 'video.live_stream.recording',
  LIVE_STREAM_ACTIVE = 'video.live_stream.active',
  LIVE_STREAM_DISCONNECTED = 'video.live_stream.disconnected',
  LIVE_STREAM_IDLE = 'video.live_stream.idle',
  LIVE_STREAM_UPDATED = 'video.live_stream.updated',
  LIVE_STREAM_ENABLED = 'video.live_stream.enabled',
  LIVE_STREAM_DISABLED = 'video.live_stream.disabled',
  LIVE_STREAM_DELETED = 'video.live_stream.deleted',
  LIVE_STREAM_WARNING = 'video.live_stream.warning',

  // Simulcast Target Events
  SIMULCAST_TARGET_CREATED = 'video.live_stream.simulcast_target.created',
  SIMULCAST_TARGET_IDLE = 'video.live_stream.simulcast_target.idle',
  SIMULCAST_TARGET_STARTING = 'video.live_stream.simulcast_target.starting',
  SIMULCAST_TARGET_BROADCASTING = 'video.live_stream.simulcast_target.broadcasting',
  SIMULCAST_TARGET_ERRORED = 'video.live_stream.simulcast_target.errored',
  SIMULCAST_TARGET_UPDATED = 'video.live_stream.simulcast_target.updated',
  SIMULCAST_TARGET_DELETED = 'video.live_stream.simulcast_target.deleted',
}
