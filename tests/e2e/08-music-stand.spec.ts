import { test, expect } from "@playwright/test";
import { seedAuthentication, setSessionCookie } from "./helpers/session";
import { resetLibrary, seedSheet } from "./helpers/library";

const SHEET_ID = "wonderwall.pro";
const TRACK_ID = "trk-stand-1";

const SHEET_CONTENT = [
  "{title: Wonderwall}",
  "{artist: Oasis}",
  `{spotify_track_id: ${TRACK_ID}}`,
  "",
  "[Em]Today is [G]gonna be the day",
  "[C]That [D]they're gonna throw it back to you",
].join("\n");

test.describe("Music stand", () => {
  test.beforeEach(async ({ context }) => {
    resetLibrary();
    seedAuthentication();
    seedSheet(SHEET_ID, SHEET_CONTENT);
    await setSessionCookie(context);
  });

  test("follows the song on a quiet stand and does not touch playback", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    let playbackHits = 0;
    await page.route("**/api/spotify/playback**", (route) => {
      playbackHits += 1;
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.route("**/api/auth/status", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ authenticated: true, userId: "e2e_test_user" }),
      })
    );
    await page.route("**/api/now-playing", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          trackId: TRACK_ID,
          title: "Wonderwall",
          artists: ["Oasis"],
          albumArt: null,
          progressMs: 8_000,
          durationMs: 258_000,
          isPlaying: true,
          sampleAgeMs: 0,
        }),
      })
    );
    await page.route("**/api/library/match**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          match: {
            id: SHEET_ID,
            title: "Wonderwall",
            artist: "Oasis",
            format: "chordpro",
            spotifyTrackId: TRACK_ID,
            parseError: false,
            songKey: "oasis||wonderwall",
          },
          confidence: "exact",
          allMatches: [],
        }),
      })
    );
    await page.route(`**/api/library/${encodeURIComponent(SHEET_ID)}`, (route) => {
      if (route.request().method() !== "GET") return route.fulfill({ status: 200, body: "{}" });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ content: SHEET_CONTENT }),
      });
    });
    await page.route("**/api/prefs", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          autoScroll: true,
          showChordDiagrams: true,
          chordStrip: false,
          songPreferences: {},
          trackOverrides: {},
          songTranspose: {},
          preferredVersion: {},
          splitView: {},
        }),
      })
    );
    await page.route("**/api/spotify/recently-played", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ tracks: [] }) })
    );
    await page.route("**/api/chord-diagrams", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ overrides: {} }) })
    );

    await page.goto("/");
    const stand = page.getByRole("region", { name: "Music stand" });
    await expect(stand).toBeVisible();
    await expect(stand.getByText("Wonderwall")).toBeVisible();
    await expect(stand.locator("div").getByText("Em", { exact: true })).toBeVisible();
    await expect(stand.getByText("Today is gonna be the day")).toBeVisible();
    await expect(stand.getByText("Auto-scroll")).toHaveCount(0);
    const box = await stand.boundingBox();
    expect(box?.width).toBeGreaterThan(1200);
    expect(box?.height).toBeGreaterThan(700);

    await page.keyboard.press(" ");
    await page.keyboard.press("l");
    expect(playbackHits).toBe(0);

    await page.screenshot({ path: "/tmp/music-stand.png" });

    await page.keyboard.press("Escape");
    await expect(page.getByText("Auto-scroll")).toBeVisible();
    await expect(stand).toBeHidden();
  });
});
