import { readFile, writeFile } from "node:fs/promises";

const USERNAME = "ducc13";
const SOURCE_URL = `https://github.com/users/${USERNAME}/contributions`;
const OUTPUT_PATH = new URL("../contributions.json", import.meta.url);

function parseCount(tooltipText) {
  const trimmed = tooltipText.trim();
  if (trimmed.startsWith("No contributions")) return 0;
  const match = trimmed.match(/^(\d+)\s+contribution/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

async function main() {
  const response = await fetch(SOURCE_URL, {
    headers: {
      "User-Agent": "ducc13-site-updater",
      Accept: "text/html",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch contributions (${response.status} ${response.statusText})`);
  }

  const html = await response.text();

  // Map component id -> exact contribution count from <tool-tip for="...">
  const countsById = new Map();
  const tooltipRegex = /<tool-tip[^>]*\bfor="(contribution-day-component-[^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  for (const match of html.matchAll(tooltipRegex)) {
    countsById.set(match[1], parseCount(match[2]));
  }

  // Extract each day cell's date, level, and component id
  const days = [];
  const cellRegex = /<td\b([^>]*\bclass="ContributionCalendar-day"[^>]*)>/g;
  for (const match of html.matchAll(cellRegex)) {
    const attrs = match[1];
    const dateMatch = attrs.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    const levelMatch = attrs.match(/\bdata-level="([0-4])"/);
    const idMatch = attrs.match(/\bid="(contribution-day-component-[^"]+)"/);

    if (!dateMatch || !levelMatch || !idMatch) continue;

    const date = dateMatch[1];
    const level = Number.parseInt(levelMatch[1], 10);
    const count = countsById.get(idMatch[1]) ?? 0;

    days.push({ date, count, level });
  }

  if (days.length === 0) {
    throw new Error("No contribution day cells parsed from GitHub response");
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  const totalContributions = days.reduce((sum, day) => sum + day.count, 0);

  try {
    const existingRaw = await readFile(OUTPUT_PATH, "utf8");
    const existing = JSON.parse(existingRaw);
    if (
      existing?.totalContributions === totalContributions &&
      JSON.stringify(existing?.days) === JSON.stringify(days)
    ) {
      console.log(`Contributions unchanged (${totalContributions} total). Skipping write.`);
      return;
    }
  } catch {
    // Proceed to write if contributions.json does not exist or cannot be parsed.
  }

  const payload = {
    username: USERNAME,
    updatedAt: new Date().toISOString(),
    totalContributions,
    days,
  };

  await writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`Wrote ${days.length} days (${totalContributions} total contributions).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
