import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import nextConfig from "../../next.config";
import { getFycCampaign } from "./fyc-content";

const ALBUM = "/music/shadows-of-a-ghost-town";

test("the Shadows campaign has no route, even with its WordPress page published", async () => {
  assert.equal(existsSync("src/app/fyc/shadows-of-a-ghost-town/page.tsx"), false);
  await assert.rejects(getFycCampaign("shadows-of-a-ghost-town"), /Unknown FYC campaign slug/);
});

test("the build fetches no campaign assets for the album's WordPress page", () => {
  const ids = /FYC_PAGE_IDS = \[([^\]]*)\]/.exec(readFileSync("scripts/fetch-fyc-assets.mjs", "utf8"));
  assert.ok(ids, "FYC_PAGE_IDS not found");
  assert.deepEqual(ids[1].split(",").map((s) => Number(s.trim())), [4566]);
});

test("old campaign links land on the album page", async () => {
  const config = await nextConfig;
  const redirects = (await config.redirects!()) as { source: string; destination: string }[];
  const to = (source: string) => redirects.find((r) => r.source === source)?.destination;
  assert.equal(to("/fyc/shadows-of-a-ghost-town"), ALBUM);
  assert.equal(to("/shadows-of-a-ghost-town"), ALBUM);
  assert.equal(to("/fyc"), "/music");
});
