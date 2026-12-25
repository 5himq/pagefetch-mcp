# PR drafts (internal notes, not yet submitted)

## 1. awesome-x402 (proposed addition: MCP section)

Title: Add pagefetch-mcp: MCP server that pays per request with x402

Body:

Hi, adding a small MCP server I built on top of an x402-native API:

- What it is: an MCP (Model Context Protocol) server exposing two tools:
  a free `info` tool and a paid `fetch` tool that returns web pages as
  clean text.
- How it pays: built with `@x402/fetch` + `@x402/evm` (exact scheme,
  `eip155:8453`). On a 402 it signs an exact USDC payment from the
  operator's EOA and retries automatically. No accounts, no API keys.
- Why it matters for the list: a working example of an agentic buyer
  inside an MCP tool loop, against an upstream API that is x402-only.
- Repo: https://github.com/5himq/pagefetch-mcp

Checks: README includes setup + client config example; MIT license; no
credentials in the repo.

## 2. awesome-mcp-servers (proposed addition)

Title: Add pagefetch-mcp (web page fetching, x402 micropayments)

Suggested category: Web Scraping & Data Extraction.

One-line entry draft:

- **[pagefetch-mcp](https://github.com/5himq/pagefetch-mcp)** - Fetch web pages as clean text via MCP; per-request x402 micropayments (USDC on Base), no accounts or API keys.
