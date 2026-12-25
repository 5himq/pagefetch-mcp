#!/usr/bin/env node
/**
 * pagefetch-mcp: an MCP server that fetches web pages as clean text and pays
 * the fetch API per request with x402 (exact, Base USDC). Bring your own key.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { wrapFetchWithPayment, x402Client } from "@x402/fetch";
import { ExactEvmScheme, toClientEvmSigner } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";
import { createPublicClient, http } from "viem";
import { base } from "viem/chains";

export const BASE_URL = process.env.PAGEFETCH_API_BASE || "https://pagefetch-api.kasegi-5h.workers.dev";
export const NETWORK = process.env.PAGEFETCH_NETWORK || "eip155:8453";
export const RPC_URL = process.env.PAGEFETCH_RPC_URL || "https://mainnet.base.org";

export function createPaymentFetch(opts = {}) {
  const key = opts.privateKey ?? process.env.EVM_PRIVATE_KEY;
  if (!key) {
    throw new Error(
      "EVM_PRIVATE_KEY is not set. pagefetch_fetch pays per request with x402 (exact scheme on " +
        NETWORK +
        ", USDC). Set EVM_PRIVATE_KEY to an EOA funded with a small amount of USDC on Base."
    );
  }
  const account = privateKeyToAccount(key.startsWith("0x") ? key : "0x" + key);
  const publicClient = createPublicClient({ chain: base, transport: http(opts.rpcUrl ?? RPC_URL) });
  const signer = toClientEvmSigner(account, publicClient);
  const client = new x402Client();
  client.register(NETWORK, new ExactEvmScheme(signer));
  return wrapFetchWithPayment(globalThis.fetch, client);
}

export function createServer() {
  const server = new McpServer({ name: "pagefetch-mcp", version: "0.1.0" });
  let fetchPaid = null;

  async function paidGet(path) {
    if (!fetchPaid) {
      try { fetchPaid = createPaymentFetch(); }
      catch (e) { return { error: e.message }; }
    }
    // A 402 with an empty body after payment means the middleware served the
    // resource but the settlement call failed; retrying once issues a fresh
    // payment and usually lands (transient facilitator failure).
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchPaid(BASE_URL + path);
        const body = await res.text();
        if (res.status === 402 && body.trim() === "{}" && attempt === 0) continue;
        if (!res.ok) return { error: "HTTP " + res.status + " from pagefetch: " + body.slice(0, 1000) };
        return { body };
      } catch (e) {
        if (attempt === 1) return { error: "request failed: " + (e?.message || String(e)) };
      }
    }
    return { error: "request failed after retry" };
  }

  server.registerTool(
    "pagefetch_info",
    {
      title: "Pagefetch info",
      description:
        "Free (no payment): usage notes, pricing and limits of the pagefetch API. Call this first.",
      inputSchema: {},
    },
    async () => {
      const res = await fetch(BASE_URL + "/llms.txt");
      const text = await res.text();
      return { content: [{ type: "text", text: text.slice(0, 6000) }] };
    }
  );

  server.registerTool(
    "pagefetch_fetch",
    {
      title: "Pagefetch fetch",
      description:
        "Fetch a URL and return clean, readable text of the page. Paid per request via x402: the server signs an exact USDC payment on Base from EVM_PRIVATE_KEY automatically on a 402 response. Only fetch URLs you need.",
      inputSchema: { url: z.string().url().describe("Absolute http(s) URL of the page to fetch") },
    },
    async ({ url }) => {
      if (!fetchPaid) {
        try {
          fetchPaid = createPaymentFetch();
        } catch (e) {
          return {
            content: [{ type: "text", text: "pagefetch_fetch unavailable: " + e.message }],
            isError: true,
          };
        }
      }
      let res;
      try {
        res = await fetchPaid(BASE_URL + "/fetch?url=" + encodeURIComponent(url));
      } catch (e) {
        return {
          content: [{ type: "text", text: "fetch failed: " + (e?.message || String(e)) }],
          isError: true,
        };
      }
      const body = await res.text();
      if (!res.ok) {
        return {
          content: [{ type: "text", text: "HTTP " + res.status + " from pagefetch: " + body.slice(0, 1000) }],
          isError: true,
        };
      }
      return { content: [{ type: "text", text: body.slice(0, 20000) }] };
    }
  );

  server.registerTool(
    "pagefetch_batch",
    {
      title: "Pagefetch batch",
      description:
        "Fetch up to 15 URLs in one paid call (flat price per batch call) and return an array of page extractions (title, meta, links, JSON-LD, clean text). Shares the same 7-day per-URL cache as single fetches.",
      inputSchema: {
        urls: z.array(z.string().url()).min(1).max(15).describe("Up to 15 absolute http(s) URLs to fetch"),
      },
    },
    async ({ urls }) => {
      if (!fetchPaid) {
        try {
          fetchPaid = createPaymentFetch();
        } catch (e) {
          return {
            content: [{ type: "text", text: "pagefetch_batch unavailable: " + e.message }],
            isError: true,
          };
        }
      }
      // Proportional billing: below 5 URLs the flat batch price ($0.015) costs
      // more than N single fetches ($0.003 each), so fan out to /fetch instead.
      if (urls.length < 5) {
        const results = await Promise.all(
          urls.map(async (u) => {
            const r = await fetchPaid(BASE_URL + "/fetch?url=" + encodeURIComponent(u));
            const b = await r.text();
            if (!r.ok) return { url: u, error: "HTTP " + r.status, detail: b.slice(0, 300) };
            try { return JSON.parse(b); } catch { return { url: u, error: "bad JSON", detail: b.slice(0, 300) }; }
          })
        );
        return { content: [{ type: "text", text: JSON.stringify({ count: results.length, results }).slice(0, 40000) }] };
      }
      let res;
      try {
        const q = urls.map((u) => "url=" + encodeURIComponent(u)).join("&");
        res = await fetchPaid(BASE_URL + "/batch?" + q);
      } catch (e) {
        return {
          content: [{ type: "text", text: "batch fetch failed: " + (e?.message || String(e)) }],
          isError: true,
        };
      }
      const body = await res.text();
      if (!res.ok) {
        return {
          content: [{ type: "text", text: "HTTP " + res.status + " from pagefetch: " + body.slice(0, 1000) }],
          isError: true,
        };
      }
      return { content: [{ type: "text", text: body.slice(0, 40000) }] };
    }
  );


  server.registerTool(
    "pagefetch_brain_extract",
    {
      title: "Pagefetch brain extract",
      description:
        "AI-powered structured extraction from a web page (title, summary, entities, key_points, topics, sentiment). $0.005 per call, paid via x402 (USDC on Base). Check pagefetch_info or the free /brain/ready endpoint first.",
      inputSchema: { url: z.string().url().describe("Absolute http(s) URL of the page to extract from") },
    },
    async ({ url }) => {
      const r = await paidGet("/brain/extract?url=" + encodeURIComponent(url));
      if (r.error) return { content: [{ type: "text", text: "pagefetch_brain_extract unavailable: " + r.error }], isError: true };
      return { content: [{ type: "text", text: r.body.slice(0, 20000) }] };
    }
  );

  server.registerTool(
    "pagefetch_brain_summarize",
    {
      title: "Pagefetch brain summarize",
      description:
        "AI-powered summary of a web page (up to 5 sentences, page language, key points). $0.002 per call, paid via x402 (USDC on Base). Check pagefetch_info or the free /brain/ready endpoint first.",
      inputSchema: { url: z.string().url().describe("Absolute http(s) URL of the page to summarize") },
    },
    async ({ url }) => {
      const r = await paidGet("/brain/summarize?url=" + encodeURIComponent(url));
      if (r.error) return { content: [{ type: "text", text: "pagefetch_brain_summarize unavailable: " + r.error }], isError: true };
      return { content: [{ type: "text", text: r.body.slice(0, 20000) }] };
    }
  );

  return server;
}

export async function main() {
  const server = createServer();
  await server.connect(new StdioServerTransport());
}
