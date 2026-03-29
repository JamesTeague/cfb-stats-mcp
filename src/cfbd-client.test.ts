import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("initCfbdClient", () => {
  const originalEnv = process.env.CFBD_API_KEY;

  beforeEach(() => {
    vi.resetModules();
    delete process.env.CFBD_API_KEY;
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.CFBD_API_KEY = originalEnv;
    } else {
      delete process.env.CFBD_API_KEY;
    }
  });

  it("does not throw when CFBD_API_KEY is missing", async () => {
    delete process.env.CFBD_API_KEY;
    const { initCfbdClient } = await import("./cfbd-client.js");
    expect(() => initCfbdClient()).not.toThrow();
  });

  it("logs a warning when CFBD_API_KEY is missing", async () => {
    delete process.env.CFBD_API_KEY;
    const loggerModule = await import("./logger.js");
    const warnSpy = vi.spyOn(loggerModule.logger, "warn");
    const { initCfbdClient } = await import("./cfbd-client.js");
    initCfbdClient();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("CFBD_API_KEY"),
    );
    warnSpy.mockRestore();
  });

  it("configures client when CFBD_API_KEY is present", async () => {
    process.env.CFBD_API_KEY = "test-key-123";
    const { initCfbdClient } = await import("./cfbd-client.js");
    // Should not throw, should configure normally
    expect(() => initCfbdClient()).not.toThrow();
  });
});
