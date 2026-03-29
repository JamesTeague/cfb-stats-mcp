#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerAll } from "./exports.js";
import { logger } from "./logger.js";

const server = new McpServer({
  name: "cfb-stats-mcp",
  version: "0.1.0",
});

registerAll(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info("cfb-stats-mcp server running on stdio");
}

main().catch((error: unknown) => {
  logger.error("Fatal error", {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
