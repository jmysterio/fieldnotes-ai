// The posts a trip can have, one for each upload on its checklist (same codes).
// VERIFY PER PLATFORM before relying on the limits: checked 2026-12-24. YouTube's title and text limits are from its help
// pages. The rest come from other sites that disagree, so these are the lowest numbers found. They only cause a warning.
type Limits = { text: number; hashtags: number; title?: number };
const YOUTUBE: Limits = { text: 5000, hashtags: 15, title: 100 };
const TIKTOK: Limits = { text: 2200, hashtags: 5 };
const INSTAGRAM: Limits = { text: 2200, hashtags: 5 };

export type Piece = { code: string; name: string; ask: string; limits: Limits };

export const PIECES: Piece[] = [
  { code: "youtube-video", name: "YouTube video", ask: "a title for a long YouTube video on the first line, then an empty line, then its description", limits: YOUTUBE },
  { code: "youtube-short", name: "YouTube Short", ask: "a title for a YouTube Short on the first line, then an empty line, then a one or two sentence description", limits: YOUTUBE },
  { code: "youtube-short-2", name: "Second YouTube Short", ask: "a title for a YouTube Short about a smaller moment of the trip on the first line, then an empty line, then a one or two sentence description", limits: YOUTUBE },
  { code: "tiktok-video", name: "TikTok video", ask: "a short caption for a TikTok video", limits: TIKTOK },
  { code: "instagram-reel", name: "Instagram Reel", ask: "a short caption for an Instagram Reel", limits: INSTAGRAM },
  { code: "tiktok-carousel", name: "TikTok carousel", ask: "a caption for a set of photos on TikTok", limits: TIKTOK },
  { code: "instagram-carousel", name: "Instagram carousel", ask: "a caption for a set of photos on Instagram", limits: INSTAGRAM },
];
export const pieceOf = (code: unknown) => PIECES.find((p) => p.code === code);
