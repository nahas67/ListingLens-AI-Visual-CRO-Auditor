import type { ProviderRequest, ProviderResponse } from './types';

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

function isReasoningModel(model: string): boolean {
  const m = model.toLowerCase();
  return m.startsWith('o1') || m.startsWith('o3') || m.startsWith('o4');
}

export async function runOpenAIStage(req: ProviderRequest): Promise<ProviderResponse> {
  const apiKey = req.apiKey?.trim();
  if (!apiKey) {
    throw new Error('OpenAI API key is not configured.');
  }

  const userContent: Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string; detail: 'high' } }
  > = [];

  if (req.images && req.images.length > 0) {
    req.images.forEach((img, idx) => {
      userContent.push({ type: 'text', text: `--- SLIDE ${idx + 1} ---` });
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${img.mimeType};base64,${img.base64Data}`,
          detail: 'high',
        },
      });
    });
  }

  userContent.push({ type: 'text', text: req.userPrompt });

  const reasoning = isReasoningModel(req.model);
  const body: Record<string, unknown> = {
    model: req.model,
    response_format: { type: 'json_object' },
    messages: [
      { role: reasoning ? 'developer' : 'system', content: req.systemPrompt },
      { role: 'user', content: req.images && req.images.length > 0 ? userContent : req.userPrompt },
    ],
  };

  if (reasoning) {
    body.max_completion_tokens = req.maxTokens;
  } else {
    body.temperature = req.temperature;
    body.max_tokens = req.maxTokens;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), req.timeoutMs ?? 60000);

  try {
    const res = await fetch(OPENAI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorPayload = await res.text().catch(() => '');
      throw new Error(`OpenAI API error (${res.status}): ${errorPayload.slice(0, 220) || res.statusText}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      throw new Error('OpenAI returned an empty response.');
    }

    return {
      text: content.trim(),
      model: req.model,
    };
  } finally {
    clearTimeout(timeout);
  }
}
