export interface ProviderImageInput {
  base64Data: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface ProviderRequest {
  model: string;
  systemPrompt: string;
  userPrompt: string;
  images?: ProviderImageInput[];
  temperature: number;
  maxTokens: number;
  apiKey?: string;
  timeoutMs?: number;
}

export interface ProviderResponse {
  text: string;
  model: string;
}
