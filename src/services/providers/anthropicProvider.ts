import type { ProviderRequest, ProviderResponse } from './types';

const ANTHROPIC_ENDPOINT = 'https://api.anthropic.com/v1/messages';

export async function runAnthropicStage(req: ProviderRequest): Promise<ProviderResponse> {
  const apiKey = req.apiKey?.trim();
  if (!apiKey) {
    throw new Error('Anthropic API key is not configured.');
  }

  const contentBlocks: Array<
    | { type: 'text'; text: string }
    | {
        type: 'image';
        source: {
          type: 'base64';
          media_type: 'image/jpeg' | 'image/png' | 'image/webp';
          data: string;
        };
      }
  > = [];

  if (req.images && req.images.length > 0) {
    req.images.forEach((img, idx) => {
      contentBlocks.push({ type: 'text', text: `--- SLIDE ${idx + 1} ---` });
      contentBlocks.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: img.mimeType,
          data: img.base64Data,
        },
      });
    });
  }

  contentBlocks.push({
    type: 'text',
    text: `${req.userPrompt}\n\nIMPORTANT: Return ONLY a single valid JSON object with no markdown fences or surrounding commentary.`,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), req.timeoutMs ?? 60000);

  try {
    const res = await fetch(ANTHROPIC_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: req.model,
        max_tokens: req.maxTokens,
        temperature: req.temperature,
        system: req.systemPrompt,
        messages: [{ role: 'user', content: contentBlocks }],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorPayload = await res.text().catch(() => '');
      throw new Error(`Anthropic API error (${res.status}): ${errorPayload.slice(0, 220) || res.statusText}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };

    const text = (data.content ?? [])
      .filter((block) => block.type === 'text' && typeof block.text === 'string')
      .map((block) => block.text)
      .join('\n')
      .trim();

    if (!text) {
      throw new Error('Anthropic returned an empty response.');
    }

    return {
      text,
      model: req.model,
    };
  } finally {
    clearTimeout(timeout);
  }
}
