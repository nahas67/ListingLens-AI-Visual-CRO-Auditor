import type { ProviderRequest, ProviderResponse } from './types';

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export async function runOpenRouterStage(req: ProviderRequest): Promise<ProviderResponse> {
  const apiKey = req.apiKey?.trim();
  if (!apiKey) {
    throw new Error('OpenRouter API key is not configured.');
  }

  const userContent: Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } }
  > = [];

  if (req.images && req.images.length > 0) {
    req.images.forEach((img, idx) => {
      userContent.push({ type: 'text', text: `--- SLIDE ${idx + 1} ---` });
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${img.mimeType};base64,${img.base64Data}`,
        },
      });
    });
  }

  userContent.push({ type: 'text', text: req.userPrompt });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), req.timeoutMs ?? 60000);

  try {
    const res = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
        'X-Title': 'ListingLens Visual CRO Auditor',
      },
      body: JSON.stringify({
        model: req.model,
        temperature: req.temperature,
        max_tokens: req.maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: req.systemPrompt },
          { role: 'user', content: req.images && req.images.length > 0 ? userContent : req.userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorPayload = await res.text().catch(() => '');
      throw new Error(`OpenRouter API error (${res.status}): ${errorPayload.slice(0, 220) || res.statusText}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      throw new Error('OpenRouter returned an empty response.');
    }

    return {
      text: content.trim(),
      model: req.model,
    };
  } finally {
    clearTimeout(timeout);
  }
}
