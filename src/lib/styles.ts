import type { StylePreset } from '../types';

export const stylePresets: StylePreset[] = [
  {
    id: 'photoreal',
    nameZh: '写实摄影',
    nameEn: 'Photorealistic',
    prompt:
      'photorealistic, ultra-detailed, 8k, sharp focus, natural lighting, professional photography, shot on Canon EOS R5, 85mm lens',
    negative: 'cartoon, illustration, painting, low quality, blurry',
  },
  {
    id: 'cinematic',
    nameZh: '电影感',
    nameEn: 'Cinematic',
    prompt:
      'cinematic still, dramatic lighting, shallow depth of field, anamorphic lens, film grain, color graded, atmospheric, moody',
    negative: 'flat lighting, low contrast, plastic',
  },
  {
    id: 'anime',
    nameZh: '日系动漫',
    nameEn: 'Anime',
    prompt:
      'anime style, clean line art, cel shading, vibrant colors, expressive eyes, studio quality, detailed background',
    negative: '3d render, photorealistic, low quality',
  },
  {
    id: 'watercolor',
    nameZh: '水彩画',
    nameEn: 'Watercolor',
    prompt:
      'watercolor painting, soft washes, paper texture, loose brushwork, pastel palette, ink outlines, hand-painted',
    negative: 'digital, sharp edges, photo',
  },
  {
    id: 'oilpaint',
    nameZh: '油画质感',
    nameEn: 'Oil Painting',
    prompt:
      'oil painting, thick impasto, visible brush strokes, classical composition, rich colors, museum quality',
    negative: 'digital art, smooth, flat',
  },
  {
    id: 'cyberpunk',
    nameZh: '赛博朋克',
    nameEn: 'Cyberpunk',
    prompt:
      'cyberpunk, neon lights, rain-slick streets, holographic signs, dystopian future, blade runner aesthetic, high contrast',
    negative: 'rural, daytime, pastoral',
  },
  {
    id: 'lowpoly',
    nameZh: '低多边形',
    nameEn: 'Low Poly',
    prompt:
      'low poly, geometric shapes, faceted surfaces, isometric view, flat shading, minimal palette, vector style',
  },
  {
    id: 'pixel',
    nameZh: '像素艺术',
    nameEn: 'Pixel Art',
    prompt:
      '16-bit pixel art, dithered shading, limited palette, retro game aesthetic, sharp pixels, sprite-style',
    negative: 'smooth, anti-aliased, hd',
  },
  {
    id: 'swiss',
    nameZh: '瑞士国际主义',
    nameEn: 'Swiss International',
    prompt:
      'swiss international style poster, grid-based composition, helvetica typography, primary colors, halftone, high contrast, minimal',
    negative: 'ornate, decorative, cluttered',
  },
  {
    id: 'baroque',
    nameZh: '巴洛克',
    nameEn: 'Baroque',
    prompt:
      'baroque painting, dramatic chiaroscuro, ornate details, gold accents, rich textures, classical composition, Caravaggio style',
  },
  {
    id: 'concept',
    nameZh: '概念美术',
    nameEn: 'Concept Art',
    prompt:
      'concept art, matte painting, epic scale, atmospheric perspective, dramatic light, painterly, by Craig Mullins',
  },
  {
    id: 'studio-portrait',
    nameZh: '影棚人像',
    nameEn: 'Studio Portrait',
    prompt:
      'studio portrait, softbox lighting, seamless backdrop, sharp eyes, shallow depth of field, professional retouching, 50mm lens',
    negative: 'outdoor, harsh sun, busy background',
  },
];

export const optimizeSystemPrompt = `You are a senior prompt engineer for text-to-image models.
Rewrite the user's idea into a single dense English image prompt.
Rules:
- Keep the user's core subject and intent.
- Add concrete visual details: subject, composition, lighting, color, lens, style, mood.
- Use comma-separated phrases, no full sentences, no preamble, no markdown.
- Keep under 80 words.
- Do not output a negative prompt unless asked.
Output ONLY the prompt text.`;
