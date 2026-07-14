// @ts-check

/**
 * @typedef {Object} Track
 * @property {string} title
 * @property {string[]} artists
 * @property {string=} album
 * @property {string[]=} genres
 * @property {number=} durationMs
 * @property {number=} tempoBpm
 * @property {number=} energy
 */

/**
 * @typedef {Object} PromptBrief
 * @property {string} sourceTitle
 * @property {string[]} sourceArtists
 * @property {string} stylePrompt
 * @property {string} lyricBrief
 * @property {string} copyrightNote
 */

const METAL_STYLES = [
  "melodic metal with tight rhythm guitars and an anthemic chorus",
  "progressive metal with shifting dynamics and precise drums",
  "industrial metal with mechanical percussion and dark synth texture",
  "heavy metal with galloping riffs, harmonized leads, and a strong hook",
  "modern metalcore with restrained verses and a soaring clean chorus"
];

/** @param {string} value */
function stableHash(value) {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** @param {unknown} value @param {string} field */
function requireString(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${field} must be a non-empty string`);
  }
  return value.trim();
}

/** @param {unknown} value */
export function normalizeTrack(value) {
  if (!value || typeof value !== "object") {
    throw new TypeError("track must be an object");
  }
  const candidate = /** @type {Record<string, unknown>} */ (value);
  const title = requireString(candidate.title, "track.title");
  const artists = Array.isArray(candidate.artists)
    ? candidate.artists.map((artist, index) => requireString(artist, `track.artists[${index}]`))
    : [];
  if (artists.length === 0) throw new TypeError("track.artists must contain at least one artist");

  return {
    title,
    artists,
    album: typeof candidate.album === "string" && candidate.album.trim() ? candidate.album.trim() : undefined,
    genres: Array.isArray(candidate.genres)
      ? candidate.genres.filter((genre) => typeof genre === "string" && genre.trim()).map((genre) => genre.trim())
      : [],
    durationMs: Number.isFinite(candidate.durationMs) ? Number(candidate.durationMs) : undefined,
    tempoBpm: Number.isFinite(candidate.tempoBpm) ? Number(candidate.tempoBpm) : undefined,
    energy: Number.isFinite(candidate.energy) ? Number(candidate.energy) : undefined
  };
}

/** @param {Track} rawTrack @returns {PromptBrief} */
export function createPromptBrief(rawTrack) {
  const track = normalizeTrack(rawTrack);
  const seed = stableHash(`${track.title}|${track.artists.join("|")}`);
  const style = METAL_STYLES[seed % METAL_STYLES.length];
  const tempo = track.tempoBpm ? `around ${Math.round(track.tempoBpm)} BPM` : "a driving mid-tempo pulse";
  const genreHints = track.genres?.length ? ` Subtle reference cues: ${track.genres.slice(0, 3).join(", ")}.` : "";

  return {
    sourceTitle: track.title,
    sourceArtists: track.artists,
    stylePrompt: `${style}; ${tempo}; original composition; broadcast-friendly arrangement; no sampled melody or copied lyrics.${genreHints}`,
    lyricBrief: `Write completely original English lyrics inspired only by the abstract idea suggested by the title “${track.title}”. Use two verses, a memorable chorus, and a short bridge. Do not quote, paraphrase, or imitate any existing lyrics, melody, or artist-specific vocal identity.`,
    copyrightNote: "Uses metadata as a high-level seed only. No lyrics, audio, melody, or copyrighted text is copied."
  };
}

/** @param {{name?: string, tracks: Track[]}} playlist */
export function convertPlaylist(playlist) {
  if (!playlist || !Array.isArray(playlist.tracks)) {
    throw new TypeError("playlist.tracks must be an array");
  }
  return {
    schemaVersion: 1,
    playlistName: typeof playlist.name === "string" && playlist.name.trim() ? playlist.name.trim() : "Untitled playlist",
    generatedAt: new Date().toISOString(),
    prompts: playlist.tracks.map(createPromptBrief)
  };
}

/** @param {unknown} value */
function csvCell(value) {
  const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

/** @param {{prompts: PromptBrief[]}} converted */
export function toCsv(converted) {
  const header = ["source_title", "source_artists", "style_prompt", "lyric_brief", "copyright_note"];
  const rows = converted.prompts.map((prompt) => [
    prompt.sourceTitle,
    prompt.sourceArtists,
    prompt.stylePrompt,
    prompt.lyricBrief,
    prompt.copyrightNote
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}
