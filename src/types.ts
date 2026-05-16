export interface Settings {
  baseUrl: string;
  apiKey: string;
  imageModel: string;
  llmModel: string;
  imageEndpoint: 'images/generations' | 'images/edits';
}

export type Quality = 'auto' | 'low' | 'medium' | 'high' | 'standard' | 'hd';
export type OutputFormat = 'png' | 'jpeg' | 'webp';
export type Background = 'auto' | 'transparent' | 'opaque';

export interface GeneratedImage {
  id: string;
  blob: Blob;
  prompt: string;
  negativePrompt?: string;
  model: string;
  size: string;
  quality?: Quality;
  outputFormat?: OutputFormat;
  background?: Background;
  seed?: number;
  mode: 'text2img' | 'img2img' | 'flow';
  createdAt: number;
  refImageId?: string;
}

export interface ModelInfo {
  id: string;
  owned_by?: string;
}

export interface StylePreset {
  id: string;
  nameZh: string;
  nameEn: string;
  prompt: string;
  negative?: string;
}
