# PR drafts (internal notes, not yet submitted)

## 1. awesome-x402 (proposed addition: MCP section)

Title: Add pagefetch-mcp: MCP server that pays per request with x402

Body:

Hi, adding a small MCP server I built on top of an x402-native API:

- What it is: an MCP (Model Context Protocol) server exposing five tools:
  a free `info` tool; paid `fetch` ($0.003) returning web pages as clean
  text; `batch` (flat $0.015 for 5-15 URLs, per-URL below that); and two
  AI-powered tools, `brain_summarize` ($0.002, up-to-5-sentence summary in
  the page language) and `brain_extract` ($0.005, structured
  title/summary/entities/key_points/topics/sentiment).
- How it pays: built with `@x402/fetch` + `@x402/evm` (exact scheme,
  `eip155:8453`). On a 402 it signs an exact USDC payment from the
  operator's EOA and retries automatically. No accounts, no API keys.
- Why it matters for the list: a working example of an agentic buyer
  inside an MCP tool loop, against an upstream API that is x402-only.
- Also usable with the free preflight: the upstream API publishes
  `llms.txt` and a free `/brain/ready` check, so agents can read pricing
  and availability before paying anything.
- Repo: https://github.com/5himq/pagefetch-mcp

Checks: README includes setup + client config example; MIT license; no
credentials in the repo.

## 2. awesome-mcp-servers (proposed addition)

Title: Add pagefetch-mcp (web page fetching, x402 micropayments)

Suggested category: Web Scraping & Data Extraction.

One-line entry draft:

- **[pagefetch-mcp](https://github.com/5himq/pagefetch-mcp)** - Web pages and AI extraction via MCP; per-request x402 micropayments (USDC on Base, from $0.002), no accounts or API keys.
