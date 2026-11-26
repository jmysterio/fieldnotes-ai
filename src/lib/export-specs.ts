// Photo and video specs to export to, read from each platform's own help pages.
// Platforms change these: re-check the sources and bump CHECKED_ON when you do.

export const CHECKED_ON = "2026-11-26";

export type Spec = { what: string; value: string; source: string };
export type Platform = { name: string; specs: Spec[] };

const TIKTOK_HELP = "https://support.tiktok.com/en/using-tiktok/creating-videos/creator-tools-on-tiktok";
const TIKTOK_DEV = "https://developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide";
const IG_PHOTO = "https://help.instagram.com/1631821640426723";
const IG_REELS = "https://help.instagram.com/1038071743007909";
const YT_ENCODE = "https://support.google.com/youtube/answer/1722171";
const YT_SIZE = "https://support.google.com/youtube/answer/6375112";
const YT_SHORTS = "https://support.google.com/youtube/answer/10059070";
const YT_THUMB = "https://support.google.com/youtube/answer/72431";

export const EXPORT_SPECS: Platform[] = [
  {
    name: "TikTok",
    specs: [
      { what: "Video file", value: "MP4 or WebM, under 10 GB, up to 30 minutes (web upload)", source: TIKTOK_HELP },
      { what: "Video size", value: "Vertical, 720 × 1280 or higher. 1080 × 1920 is the same shape in full HD", source: TIKTOK_HELP },
      { what: "Photos", value: "JPEG or WebP, up to 1080p, 20 MB each (from TikTok's developer docs)", source: TIKTOK_DEV },
    ],
  },
  {
    name: "Instagram",
    specs: [
      { what: "Feed photos", value: "1080 px wide, between 1.91:1 and 3:4 (1080 × 566 to 1080 × 1440). Other shapes get cropped", source: IG_PHOTO },
      { what: "Reels", value: "Between 1.91:1 and 9:16, at least 720 px and 30 fps", source: IG_REELS },
      { what: "Reel cover", value: "420 × 654 px", source: IG_REELS },
    ],
  },
  {
    name: "YouTube",
    specs: [
      { what: "Videos", value: "MP4, H.264 video, AAC audio at 48 kHz, same frame rate you recorded", source: YT_ENCODE },
      { what: "Video size", value: "16:9 at 1920 × 1080 (about 8 Mbps at 30 fps) or 3840 × 2160", source: YT_SIZE },
      { what: "Shorts", value: "Vertical or square, up to 3 minutes, 1080p max", source: YT_SHORTS },
      { what: "Thumbnails", value: "JPG or PNG under 50 MB. 16:9 at 3840 × 2160 (Shorts: 9:16 at 2160 × 3840)", source: YT_THUMB },
    ],
  },
];
