export type CategorySlug = 'formfit' | 'creatorkit' | 'pdfpocket';

export type ToolStatus = 'live' | 'coming-soon';

export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface ToolStep {
  title: string;
  description: string;
}

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  category: CategorySlug;
  status: ToolStatus;
  href: string;
  popular?: boolean;
  recentlyAdded?: boolean;
  addedDate?: string;
  keywords: string[];
  iconName:
    | 'minimize'
    | 'pen-tool'
    | 'id-card'
    | 'maximize'
    | 'repeat'
    | 'eraser'
    | 'instagram'
    | 'youtube'
    | 'layout'
    | 'briefcase'
    | 'eye'
    | 'files'
    | 'scissors'
    | 'file-down'
    | 'rotate-cw'
    | 'image-plus'
    | 'images'
    | 'file-output';
  seoTitle?: string;
  seoDescription?: string;
  introParagraphs?: string[];
  steps?: ToolStep[];
  faqs?: ToolFAQ[];
  relatedToolIds?: string[];
}

export interface CategoryDefinition {
  slug: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  href: string;
  badgeText: string;
  accentLabel: string;
  seoTitle: string;
  seoDescription: string;
  useCases: string[];
}
