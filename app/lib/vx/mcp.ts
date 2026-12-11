import { acct } from './transport';
import { PATHS, type PathId } from './config';

type Json = Record<string, unknown>;
const HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };

export class McpClient {
  private n = 0;
  readonly path: string;
  constructor(server: string, private signal?: AbortSignal) {
    this.path = `/api/v2/databases/EVENTINTEL_DEMO/schemas/ANALYTICS/mcp-servers/${server}`;
  }

  private async rpc(method: string, params: Json = {}): Promise<Json> {
    const id = ++this.n;
    const r = await acct(this.path, { method: 'POST', headers: HEADERS, body: JSON.stringify({ jsonrpc: '2.0', id, method, params }), timeoutMs: 280_000, signal: this.signal });
    const text = await r.text();
    if (!r.ok) throw new Error(`MCP ${method} failed with HTTP ${r.status}: ${text.replace(/\s+/g, ' ').slice(0, 200)}`);
    if (/^(event:|data:)/m.test(text)) {
      const msgs = text.split('\n').filter((l) => l.startsWith('data:')).map((l) => JSON.parse(l.slice(5).trim()) as Json);
      return msgs.find((m) => m.id === id) ?? msgs[msgs.length - 1];
    }
    return JSON.parse(text) as Json;
  }

  async tools(): Promise<{ name: string; description?: string; inputSchema?: Json }[]> {
    await this.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'eventintel-demo', version: '1' } });
    const res = (await this.rpc('tools/list')) as { result: { tools: { name: string; description?: string; inputSchema?: Json }[] } };
    return res.result.tools;
  }

  async call(name: string, args: Json): Promise<string> {
    const res = (await this.rpc('tools/call', { name, arguments: args })) as { result?: Json; error?: Json };
    return JSON.stringify(res.result ?? res).slice(0, 40_000);
  }
}

export const mcpFor = (path: PathId, signal?: AbortSignal) => new McpClient(PATHS[path].server, signal);
