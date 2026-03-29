import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { workflow as workflowContent } from "./embedded-resources.js";

export function registerResources(server: McpServer): void {

  server.resource(
    "Workflow Guide",
    "resource:///workflow",
    {
      description:
        "Complete tool inventory for cfb-stats-mcp and thumbnail-gen servers with parameters, chaining patterns, and recommended workflows. Read this to understand what tools are available and how they work together.",
      mimeType: "text/markdown",
    },
    (uri) => ({
      contents: [
        { uri: uri.href, text: workflowContent, mimeType: "text/markdown" },
      ],
    }),
  );
}
