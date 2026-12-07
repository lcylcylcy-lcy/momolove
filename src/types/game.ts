export type RouteId = 'campus' | 'office' | 'fantasy' | 'yoyo' | 'meta';

export type EndingId =
  | 'campus_true'
  | 'campus_sweet'
  | 'campus_horror_escape'
  | 'campus_horror_trapped'
  | 'fantasy_true'
  | 'fantasy_sweet'
  | 'fantasy_horror_escape'
  | 'fantasy_horror_trapped'
  | 'office_true'
  | 'office_sweet'
  | 'office_horror_escape'
  | 'office_horror_trapped'
  | 'yoyo_true'
  | 'yoyo_sweet'
  | 'yoyo_horror_escape'
  | 'yoyo_horror_trapped'
  | 'meta_true'
  | 'meta_reset';

export type MoodType = 'flirty' | 'shy' | 'happy' | 'sad' | 'shock' | 'horror';

export type ActionType =
  | 'walk_bump'
  | 'wave_hi'
  | 'wipe_glasses'
  | 'blush_cover'
  | 'sunset_sigh'
  | 'cheer_jump'
  | 'rain_shiver'
  | 'confess_bow'
  | 'shock_back'
  | 'royal_bow'
  | 'dance_wiggle'
  | 'dance_spin'
  | 'dance_idol'
  | 'intimate_kiss'
  | 'intimate_hug'
  | 'intimate_forehead'
  | 'intimate_whisper'
  | 'horror_stalk'
  | 'horror_twitch'
  | 'horror_lunge';

export type BgType =
  | 'sakura'
  | 'yoyo'
  | 'infirmary'
  | 'sunset'
  | 'rain'
  | 'starry'
  | 'magic'
  | 'castle'
  | 'office'
  | 'meta'
  | 'horror';

export type AccessoryKey =
  | 'butterfly'
  | 'umbrella'
  | 'crown'
  | 'sword'
  | 'circle'
  | 'tie'
  | 'office'
  | 'propeller'
  | 'truck'
  | 'eyes';

export interface CameraTarget {
  theta: number;
  radius: number;
  lookY: number;
  phi?: number;
  tilt?: number;
}

export interface StoryChoice {
  text: string;
  delta: number;
  replyMood: MoodType;
  replyAction?: ActionType;
  replySpeaker: string;
  replyText: string;
  next: string;
  triggerFakeModal?: boolean;
}

export interface StoryNode {
  id: string;
  chapter: string;
  location: string;
  bg: BgType;
  speaker: string;
  mood: MoodType;
  action: ActionType;
  cam?: CameraTarget;
  text: string;
  next?: string;
  choices?: StoryChoice[];
}

export interface EndingInfo {
  id: EndingId;
  route: RouteId | 'horror';
  title: string;
  badge: string;
  hint: string;
  desc: string;
  rank: string;
  accentColor: string;
}

export interface PhotoAdjust {
  scale: number;
  ox: number;
  oy: number;
}

export interface MarriageRecord {
  playerName: string;
  partnerName: string;
  dateStr: string;
  vowText: string;
  signatureDataUrl: string;
}

export type IntimateActionKey =
  | 'kiss'
  | 'hug'
  | 'forehead'
  | 'antenna'
  | 'whisper'
  | 'dance';

export type GiftKey = 'truck' | 'cake' | 'latte' | 'glasses' | 'garlic' | 'chili';

export type VoiceSlot = 'greeting' | 'shy' | 'horror';
