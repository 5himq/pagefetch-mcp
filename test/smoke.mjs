import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/index.js";

const server = createServer();
const client = new Client({ name: "smoke", version: "0.0.1" });
const [ct, st] = InMemoryTransport.createLinkedPair();
await Promise.all([server.connect(ct), client.connect(st)]);
const tools = await client.listTools();
console.log("tools:", tools.tools.map((t) => t.name).join(", "));
const info = await client.callTool({ name: "pagefetch_info", arguments: {} });
console.log("info ok:", info.content[0].text.slice(0, 120).replace(/\n/g, " | "));
const noKeyBatch = await client.callTool({ name: "pagefetch_batch", arguments: { urls: ["https://example.com/"] } });
console.log("no-key batch:", JSON.stringify(noKeyBatch).slice(0, 200));
const noKey = await client.callTool({ name: "pagefetch_fetch", arguments: { url: "https://example.com/" } });
console.log("no-key fetch:", JSON.stringify(noKey).slice(0, 220));
process.exit(0);
