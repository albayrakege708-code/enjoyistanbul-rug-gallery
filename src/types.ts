export type Locale = 'tr' | 'en';
export type TourMode = 'day' | 'night';
export type ViewTab = 'gallery' | 'collection' | 'blog';

export interface LocalizedText {
  tr: string;
  en: string;
}

export interface LocalizedParagraphs {
  tr: string[];
  en: string[];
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
