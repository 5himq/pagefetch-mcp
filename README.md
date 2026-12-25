# pagefetch-mcp

An MCP (Model Context Protocol) server that fetches web pages as clean, readable
text for AI agents, paying the upstream PageFetch API per request with x402
(exact scheme, USDC on Base). No accounts, no API keys, no subscriptions: each
request settles a micropayment from your own EVM wallet.

## Tools

- `pagefetch_info` (free): usage notes, pricing and limits.
- `pagefetch_fetch` (paid): fetch a URL, return clean text.
- `pagefetch_batch` (paid, flat price per call): fetch up to 15 URLs in one call and get an array of extractions.
  Fewer than 5 URLs are billed per URL ($0.003 each) by fanning out to single fetches; 5 or more use the flat $0.015 batch call, so the effective price is always proportional to the URL count.
- `pagefetch_brain_summarize` (paid, $0.002): AI-powered summary of a page (up to 5 sentences, page language, key points).
- `pagefetch_brain_extract` (paid, $0.005): AI-powered structured extraction (title, summary, entities, key_points, topics, sentiment).

## Setup

1. Fund any EVM address with a small amount of USDC on Base (a few cents is
   plenty) and export its private key:

   ```sh
   export EVM_PRIVATE_KEY=0x...
   ```

   Optional environment variables:

   | Variable | Default | Purpose |
   |---|---|---|
   | `PAGEFETCH_API_BASE` | `https://pagefetch-api.kasegi-5h.workers.dev` | API base URL |
   | `PAGEFETCH_NETWORK` | `eip155:8453` | x402 network |
   | `PAGEFETCH_RPC_URL` | `https://mainnet.base.org` | EVM RPC used for signing |

2. Run with any MCP client (stdio transport):

   ```sh
   npx .            # or: node bin/cli.js
   ```

   Claude Desktop / any stdio MCP client config:

   ```json
   {
     "mcpServers": {
       "pagefetch": {
         "command": "npx",
         "args": ["-y", "pagefetch-mcp"],
         "env": { "EVM_PRIVATE_KEY": "0x..." }
       }
     }
   }
   ```

## Security notes

- The private key is read from the environment only; it is never written to
  disk or logged by this server.
- Payments are exact-amount USDC transfers to the API's pay-to address; no
  approvals or allowances are granted.

## License

MIT
