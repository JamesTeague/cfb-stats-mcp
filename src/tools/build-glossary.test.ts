import { vi, describe, it, expect, beforeEach } from "vitest";

const MOCK_GLOSSARY = vi.hoisted(() => ({
  version: "1.0",
  players: {
    "jalen milro": "Jalen Milroe",
    "caleb downs": "Caleb Downs",
  },
  coaches: {
    "kalen deboer": "Kalen DeBoer",
    "kirby smart": "Kirby Smart",
  },
  terms: {
    rpo: "RPO",
    "tampa 2": "Tampa 2",
  },
  schools: {
    "ole miss": "Ole Miss",
    "texas a&m": "Texas A&M",
  },
}));

vi.mock("node:fs", () => ({
  readFileSync: vi.fn().mockReturnValue(JSON.stringify(MOCK_GLOSSARY)),
}));

vi.mock("../cfbd-client.js", () => ({
  cachedFetch: vi.fn(),
}));

vi.mock("../logger.js", () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import { buildGlossary } from "./build-glossary.js";
import { cachedFetch } from "../cfbd-client.js";

const mockCachedFetch = vi.mocked(cachedFetch);

describe("buildGlossary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns static glossary entries when called without teams", async () => {
    const result = await buildGlossary({});

    expect(result).toContain("jalen milro -> Jalen Milroe");
    expect(result).toContain("kalen deboer -> Kalen DeBoer");
    expect(result).toContain("rpo -> RPO");
    expect(result).toContain("ole miss -> Ole Miss");
    expect(mockCachedFetch).not.toHaveBeenCalled();
  });

  it("merges CFBD roster player names into glossary output", async () => {
    mockCachedFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint === "getRoster") {
        return [
          { firstName: "Jalen", lastName: "Milroe", team: "Alabama", position: "QB" },
          { firstName: "Ryan", lastName: "Williams", team: "Alabama", position: "WR" },
        ] as any;
      }
      if (endpoint === "getCoaches") {
        return [] as any;
      }
      return [] as any;
    });

    const result = await buildGlossary({ teams: ["Alabama"], year: 2024 });

    expect(result).toContain("ryan williams -> Ryan Williams");
    expect(result).toContain("Roster");
  });

  it("includes head coach names from CFBD getCoaches", async () => {
    mockCachedFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint === "getRoster") {
        return [] as any;
      }
      if (endpoint === "getCoaches") {
        return [
          {
            firstName: "Kalen",
            lastName: "DeBoer",
            seasons: [{ school: "Alabama", year: 2024 }],
          },
        ] as any;
      }
      return [] as any;
    });

    const result = await buildGlossary({ teams: ["Alabama"], year: 2024 });

    expect(result).toContain("kalen deboer -> Kalen DeBoer");
    expect(result).toContain("Coaches");
  });

  it("has all glossary keys lowercase for case-insensitive matching", async () => {
    const result = await buildGlossary({});

    // Extract all "key -> value" pairs and verify keys are lowercase
    const pairs = result.match(/^(.+?) -> .+$/gm) ?? [];
    expect(pairs.length).toBeGreaterThan(0);
    for (const pair of pairs) {
      const key = pair.split(" -> ")[0];
      expect(key).toBe(key.toLowerCase());
    }
  });

  it("formats output as readable text with section headers", async () => {
    const result = await buildGlossary({});

    expect(result).toContain("## Static Glossary");
    expect(result).toContain("## Players");
    expect(result).toContain("## Coaches");
    expect(result).toContain("## Terms");
    expect(result).toContain("## Schools");
  });

  it("fetches rosters for multiple teams and merges both", async () => {
    mockCachedFetch.mockImplementation(
      async (endpoint: string, params: Record<string, unknown>) => {
        if (endpoint === "getRoster") {
          if (params.team === "Alabama") {
            return [
              { firstName: "Jalen", lastName: "Milroe", team: "Alabama", position: "QB" },
            ] as any;
          }
          if (params.team === "Auburn") {
            return [
              { firstName: "Payton", lastName: "Thorne", team: "Auburn", position: "QB" },
            ] as any;
          }
        }
        if (endpoint === "getCoaches") return [] as any;
        return [] as any;
      },
    );

    const result = await buildGlossary({
      teams: ["Alabama", "Auburn"],
      year: 2024,
    });

    expect(result).toContain("## Roster: Alabama");
    expect(result).toContain("jalen milroe -> Jalen Milroe");
    expect(result).toContain("## Roster: Auburn");
    expect(result).toContain("payton thorne -> Payton Thorne");
    expect(mockCachedFetch).toHaveBeenCalledTimes(4); // getRoster + getCoaches per team
  });

  it("returns static glossary with warning when CFBD fetch fails", async () => {
    mockCachedFetch.mockRejectedValue(new Error("API unavailable"));

    const result = await buildGlossary({ teams: ["Alabama"], year: 2024 });

    // Static content still present
    expect(result).toContain("jalen milro -> Jalen Milroe");
    expect(result).toContain("## Static Glossary");
    // Warning for failed fetch
    expect(result).toContain("Warning");
    expect(result).toContain("API unavailable");
  });

  it("defaults year to current year when not provided", async () => {
    const currentYear = new Date().getFullYear();
    mockCachedFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint === "getRoster") return [] as any;
      if (endpoint === "getCoaches") return [] as any;
      return [] as any;
    });

    await buildGlossary({ teams: ["Alabama"] });

    expect(mockCachedFetch).toHaveBeenCalledWith(
      "getRoster",
      expect.objectContaining({ year: currentYear }),
      expect.any(Function),
    );
  });

  it("filters coaches to matching season year", async () => {
    mockCachedFetch.mockImplementation(async (endpoint: string) => {
      if (endpoint === "getRoster") return [] as any;
      if (endpoint === "getCoaches") {
        return [
          {
            firstName: "Nick",
            lastName: "Saban",
            seasons: [{ school: "Alabama", year: 2023 }],
          },
          {
            firstName: "Kalen",
            lastName: "DeBoer",
            seasons: [{ school: "Alabama", year: 2024 }],
          },
        ] as any;
      }
      return [] as any;
    });

    const result = await buildGlossary({ teams: ["Alabama"], year: 2024 });

    expect(result).toContain("kalen deboer -> Kalen DeBoer");
    // Saban's season is 2023, should not appear under dynamic coaches for 2024
    const dynamicCoachSection = result.split("## Coaches: Alabama")[1] ?? "";
    expect(dynamicCoachSection).not.toContain("nick saban -> Nick Saban");
  });
});
