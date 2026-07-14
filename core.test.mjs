import assert from "node:assert/strict";
import { convertPlaylist, createPromptBrief, toCsv } from "./core.mjs";
import { parseSpotifyPlaylistId } from "./spotify.mjs";

const track = { title: "Glass Horizon", artists: ["Example Artist"], genres: ["synthwave"], tempoBpm: 128 };
const first = createPromptBrief(track);
const second = createPromptBrief(track);
assert.deepEqual(first, second, "prompt selection should be deterministic");
assert.match(first.stylePrompt, /original composition/);
assert.match(first.lyricBrief, /Do not quote/);
assert.equal(parseSpotifyPlaylistId("spotify:playlist:37i9dQZF1DXcBWIGoYBM5M"), "37i9dQZF1DXcBWIGoYBM5M");
assert.equal(parseSpotifyPlaylistId("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc"), "37i9dQZF1DXcBWIGoYBM5M");
assert.throws(() => parseSpotifyPlaylistId("https://spotify.link/example"), /canonical/);

const converted = convertPlaylist({ name: "Demo", tracks: [track] });
assert.equal(converted.prompts.length, 1);
assert.match(toCsv(converted), /^"source_title"/);
assert.match(toCsv(converted), /"Glass Horizon"/);
assert.throws(() => createPromptBrief({ title: "", artists: [] }), /non-empty/);

console.log("8 assertions passed");
