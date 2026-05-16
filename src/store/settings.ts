import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Settings, ModelInfo } from '../types';

interface SettingsState extends Settings {
  models: ModelInfo[];
  modelsFetchedAt: number | null;
  setSettings: (s: Partial<Settings>) => void;
  setModels: (m: ModelInfo[]) => void;
  isConfigured: () => boolean;
}

const defaults: Settings = {
  baseUrl: 'https://hk1.r7z.net',
  apiKey: '',
  imageModel: 'gpt-image-2',
  llmModel: 'gpt-5.4-mini',
  imageEndpoint: 'images/generations',
};

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...defaults,
      models: [],
      modelsFetchedAt: null,
      setSettings: (s) => set((prev) => ({ ...prev, ...s })),
      setModels: (m) => set({ models: m, modelsFetchedAt: Date.now() }),
      isConfigured: () => !!get().apiKey && !!get().baseUrl,
    }),
    { name: 'ai-image-studio:settings' },
  ),
);

const IMAGE_MODEL_HINT = /image|dall|flux|sd[-_]?\d|stable|imagen|kandinsky|midjourney|mj/i;
const LLM_MODEL_HINT = /gpt|claude|llama|qwen|mistral|gemini|deepseek|chat|o1|o3|o4|grok/i;

export function classifyModels(models: ModelInfo[]) {
  const imageModels = models.filter((m) => IMAGE_MODEL_HINT.test(m.id));
  const llmModels = models.filter((m) => LLM_MODEL_HINT.test(m.id) && !IMAGE_MODEL_HINT.test(m.id));
  return { imageModels, llmModels };
}
