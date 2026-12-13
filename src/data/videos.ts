/**
 * Project videos in public/videos, recorded from the running projects with
 * video/record.mjs: <id>.mp4, the <id>.jpg poster and <id>.<lang>.vtt captions.
 * The duration (whole seconds, rounded down like the player's clock) labels the
 * play button before anything is downloaded.
 */
export const VIDEOS: Partial<Record<string, { duration: number }>> = {
  shopclass: { duration: 57 },
  mitte: { duration: 55 },
  "bi-agent": { duration: 48 },
};
