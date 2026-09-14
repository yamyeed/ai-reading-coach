/**
 * Provider-neutral Agent HTTP adapter.
 *
 * Contract: POST JSON to VITE_AI_AGENT_URL. The request contains `input` and
 * `stream: true`. The response may be SSE, NDJSON, JSON `{content}`, or plain
 * text. This deliberately avoids an SDK or a vendor-specific message schema.
 */
export interface AgentRequest {
  book_material: string;
  reader_profile: string;
  additional_requirements?: string;
}

export interface AgentChunk {
  content?: string;
}

export type AgentStream = AsyncIterable<AgentChunk>;

function readText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const record = value as Record<string, unknown>;
  for (const key of ['content', 'text', 'output', 'answer', 'message']) {
    const text = readText(record[key]);
    if (text) return text;
  }
  return '';
}

function parseLine(line: string): string {
  const trimmed = line.trim();
  if (!trimmed || trimmed === '[DONE]') return '';
  const payload = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
  try {
    return readText(JSON.parse(payload));
  } catch {
    return payload;
  }
}

async function* parseResponse(response: Response): AsyncGenerator<AgentChunk> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!response.body || !contentType.includes('text/event-stream') && !contentType.includes('ndjson')) {
    const raw = await response.text();
    let parsed: unknown = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Plain text is a valid response in the adapter contract.
    }
    const text = readText(parsed);
    if (text) yield { content: text };
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const content = parseLine(line);
      if (content) yield { content };
    }
    if (done) break;
  }
  const content = parseLine(buffer);
  if (content) yield { content };
}

export function getConfiguredAgentUrl(): string | null {
  const url = import.meta.env.VITE_AI_AGENT_URL?.trim();
  return url || null;
}

export async function streamExternalAgent(
  url: string,
  input: AgentRequest,
  signal?: AbortSignal,
): Promise<AgentStream> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/x-ndjson, application/json, text/plain' },
    body: JSON.stringify({ input, stream: true }),
    signal,
  });
  if (!response.ok) throw new Error(`Agent endpoint returned ${response.status}`);
  return parseResponse(response);
}
