import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildAiIntegrationPrompt, type AiPromptPreset, type WidgetTheme } from '../ai-prompt.js';

const PRESETS: readonly AiPromptPreset[] = ['auto', 'standalone', 'sdk'];
const THEMES: readonly WidgetTheme[] = ['light', 'dark', 'auto'];

describe('buildAiIntegrationPrompt', () => {
  it('generates complete bilingual prompts for every preset and theme with synced configuration', () => {
    for (const locale of ['zh', 'en'] as const) {
      for (const preset of PRESETS) {
        for (const theme of THEMES) {
          const prompt = buildAiIntegrationPrompt({
            locale,
            preset,
            endpoint: 'https://captcha.my-app.dev',
            difficulty: 'hard',
            hintMode: 'recipe_hint',
            theme,
            widgetLocale: locale,
          });

          expect(prompt).toContain('https://github.com/newstarbar/craftcha');
          expect(prompt).toContain('<craftcha-widget>');
          expect(prompt).toContain('@craftcha/widget/jsx');
          expect(prompt).toContain('@craftcha/server/client');
          expect(prompt).toContain('endpoint="https://captcha.my-app.dev"');
          expect(prompt).toContain('difficulty="hard"');
          expect(prompt).toContain('hint-mode="recipe_hint"');
          expect(prompt).toContain(`theme="${theme}"`);
          expect(prompt).toContain(`locale="${locale}"`);
          expect(prompt).toContain('craftcha-response');
          expect(prompt).toContain('/v1/captcha/siteverify');
          expect(prompt).toContain('CRAFTCHA_SECRET');
          expect(prompt).toContain('mode="local"');
          // Never emit triple backticks inside the prompt so it stays safe inside Markdown fences.
          expect(prompt).not.toContain('```');
        }
      }
    }
  });

  it('uses sensible fallback endpoints and strips control characters', () => {
    const sdkPrompt = buildAiIntegrationPrompt({
      locale: 'en',
      preset: 'sdk',
      endpoint: '   ',
      difficulty: 'medium',
      hintMode: 'name',
      theme: 'auto',
    });
    expect(sdkPrompt).toContain('endpoint="/api/craftcha"');
    expect(sdkPrompt).toContain('CraftchaService');
    expect(sdkPrompt).toContain('createCraftchaFetchHandler');
    expect(sdkPrompt).toContain('createCraftchaNodeHandler');
    expect(sdkPrompt).toContain('RedisCacheAdapter');

    const standalonePrompt = buildAiIntegrationPrompt({
      locale: 'zh',
      preset: 'standalone',
      endpoint: 'https://cap.example.com"\ninjected',
      difficulty: 'easy',
      hintMode: 'icon_only',
      theme: 'dark',
    });
    expect(standalonePrompt).toContain('endpoint="https://cap.example.cominjected"');
    expect(standalonePrompt).toContain('apps/server-standalone');
    expect(standalonePrompt).toContain('CRAFTCHA_DIFFICULTY=easy');
    expect(standalonePrompt).toContain('CRAFTCHA_HINT_MODE=icon_only');
    expect(standalonePrompt).toContain('CRAFTCHA_CORS_ORIGIN');
  });

  it('matches the default prompts embedded in README.md and README.zh-CN.md', () => {
    const normalize = (s: string) => s.replace(/\r\n/g, '\n');
    const readmeEn = normalize(readFileSync(new URL('../../../../README.md', import.meta.url), 'utf8'));
    const readmeZh = normalize(readFileSync(new URL('../../../../README.zh-CN.md', import.meta.url), 'utf8'));

    const expectedEn = buildAiIntegrationPrompt({
      locale: 'en',
      preset: 'auto',
      difficulty: 'medium',
      hintMode: 'name',
      theme: 'auto',
      widgetLocale: 'en',
    });
    const expectedZh = buildAiIntegrationPrompt({
      locale: 'zh',
      preset: 'auto',
      difficulty: 'medium',
      hintMode: 'name',
      theme: 'auto',
      widgetLocale: 'zh',
    });

    expect(readmeEn).toContain('```text\n' + expectedEn + '\n```');
    expect(readmeZh).toContain('```text\n' + expectedZh + '\n```');

    // One-sentence quick integration prompt appears right at the top before Live Playground.
    const enQuickIdx = readmeEn.indexOf('### One-Sentence AI Agent Integration');
    const enPlaygroundIdx = readmeEn.indexOf('## Live Playground');
    expect(enQuickIdx).toBeGreaterThan(0);
    expect(enQuickIdx).toBeLessThan(enPlaygroundIdx);

    const zhQuickIdx = readmeZh.indexOf('### AI Agent 一句话接入');
    const zhPlaygroundIdx = readmeZh.indexOf('## 在线试玩 Playground');
    expect(zhQuickIdx).toBeGreaterThan(0);
    expect(zhQuickIdx).toBeLessThan(zhPlaygroundIdx);
  });
});
