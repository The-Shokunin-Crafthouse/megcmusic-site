import { test } from "node:test";
import assert from "node:assert/strict";
import { listenLink } from "./award";

const SPOTIFY = "https://open.spotify.com/album/x";

test("a published album page → Listen stays on the site", () => {
  assert.deepEqual(
    listenLink({ detailSlug: "shadows-of-a-ghost-town", spotify: SPOTIFY }, "https://artist"),
    { href: "/music/shadows-of-a-ghost-town", external: false },
  );
});

test("an unpublished album page → Listen opens the album on Spotify, never a 404", () => {
  assert.deepEqual(listenLink({ spotify: SPOTIFY }, "https://artist"), {
    href: SPOTIFY,
    external: true,
  });
});

test("no page and no album link → Listen opens her artist profile", () => {
  assert.deepEqual(listenLink(undefined, "https://artist"), {
    href: "https://artist",
    external: true,
  });
});
