import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { checkCfbdStatus } from "../cfbd-client.js";
import { logger } from "../logger.js";

export function registerStatusTool(server: McpServer): void {
  server.registerTool(
    "cfbd_status",
    {
      title: "CFBD Status",
      description:
        "Check CFBD API connectivity and authentication status",
    },
    async () => {
      const result = await checkCfbdStatus();
      logger.info("cfbd_status tool invoked", {
        ok: result.ok,
        message: result.message,
      });

      return {
        content: [{ type: "text" as const, text: result.message }],
        isError: !result.ok,
      };
    },
  );
}
