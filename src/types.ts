export type Locale = 'tr' | 'en';
export type TourMode = 'day' | 'night';
export type ViewTab = 'gallery' | 'rooms' | 'magazine';

export interface LocalizedText {
  tr: string;
  en: string;
}

export interface LocalizedParagraphs {
  tr: string[];
  en: string[];
}

export type RoomArchitectureStyle =
  | 'brick-mezzanine'
  | 'bedesten-dome'
  | 'roman-vault'
  | 'han-atelier';

export interface RoomArtifact {
  name: LocalizedText;
  url: string;
}

export interface RoomItem {
  id: string;
  order: number;
  code: LocalizedText;
  architectureStyle: RoomArchitectureStyle;
  title: LocalizedText;
  subtitle: LocalizedText;
  architectureNote: LocalizedText;
  lightingNote: LocalizedText;
  coverImage: string;
  prevRoomId: string;
  nextRoomId: string;
  rugIds: string[];
  ambientPalette: string[];
  artifacts: RoomArtifact[];
}

export interface RugMotif {
  id: string;
  x: number;
  y: number;
  name: LocalizedText;
  symbol: LocalizedText;
  meaning: LocalizedText;
}

export interface RugItem {
  id: string;
  sku: string;
  roomId: string;
  roomSlot: { wall: 'left' | 'right'; position: number };
  wing: 'knotted' | 'kilim';
  gallerySlot: { wall: 'left' | 'right'; z: number; index: number };
  category: 'carpet' | 'kilim';
  region: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  era: LocalizedText;
  widthCm: number;
  heightCm: number;
  sizeLabel: string;
  priceUsd: number;
  weaveType: LocalizedText;
  material: LocalizedText;
  knotDensity: LocalizedText;
  dyes: LocalizedText;
  palette: string[];
  image: string;
  detailImage: string;
  productUrl: string;
  story: LocalizedParagraphs;
  careTips: LocalizedText;
  roomAdvice: LocalizedText;
  motifs: RugMotif[];
}

export interface GoldenRule {
  num: string;
  title: LocalizedText;
  body: LocalizedText;
  rugId: string;
}

export interface CuratorLetter {
  eyebrow: LocalizedText;
  title: LocalizedText;
  image: string;
  paragraphs: LocalizedParagraphs;
  signature: string;
  signatureRole: LocalizedText;
  goldenRulesHeading: LocalizedText;
  goldenRules: GoldenRule[];
}

export interface DyeEntry {
  id: string;
  hex: string;
  name: LocalizedText;
  latin: string;
  source: LocalizedText;
  story: LocalizedText;
  rugIds: string[];
}

export type MotifSvgKey =
  | 'elibelinde'
  | 'kocboynuzu'
  | 'goz'
  | 'yasamagaci'
  | 'yildiz'
  | 'ejder';

export interface MotifLexiconEntry {
  id: string;
  svgKey: MotifSvgKey;
  name: LocalizedText;
  archetype: LocalizedText;
  meaning: LocalizedText;
  rugId: string;
}

export interface ArticleSection {
  heading: LocalizedText;
  paragraphs: LocalizedParagraphs;
}

export interface BlogArticle {
  id: string;
  slug: string;
  category: LocalizedText;
  title: LocalizedText;
  dek: LocalizedText;
  readingMinutes: number;
  coverImage: string;
  pullQuote: LocalizedText;
  sections: ArticleSection[];
  linkedRugIds: string[];
}

export interface EscalationLinks {
  whatsappUrl: string;
  emailUrl: string;
  summaryText: string;
}

export interface CuratorResponse {
  reply: string;
  suggestedFollowUps: string[];
  shouldHighlightEscalation: boolean;
  escalation: EscalationLinks;
  mode: 'gemini' | 'curator';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  escalation?: EscalationLinks;
  shouldHighlightEscalation?: boolean;
  followUps?: string[];
}
