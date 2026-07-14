#!/usr/bin/env node
// @ts-check

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { convertPlaylist, toCsv } from "./core.mjs";
import { fetchSpotifyPlaylist } from "./spotify.mjs";

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith("--")) pairs.push([value.slice(2), all[index + 1] && !all[index + 1].startsWith("--") ? all[index + 1] : true]);
  return pairs;
}, []));

if (!args.input && !args["spotify-url"]) {
  console.error("Usage: playlist-to-metal --input playlist.json [--out output] OR --spotify-url URL --client-id ID --client-secret SECRET [--out output]");
  process.exitCode = 2;
} else {
  const playlist = args.input
    ? JSON.parse(await readFile(resolve(String(args.input)), "utf8"))
    : await fetchSpotifyPlaylist(String(args["spotify-url"]), {
        clientId: String(args["client-id"] ?? process.env.SPOTIFY_CLIENT_ID ?? ""),
        clientSecret: String(args["client-secret"] ?? process.env.SPOTIFY_CLIENT_SECRET ?? "")
      });
  const converted = convertPlaylist(playlist);
  const outDir = resolve(String(args.out ?? "output"));
  await mkdir(outDir, { recursive: true });
  await Promise.all([
    writeFile(resolve(outDir, "suno-prompts.json"), JSON.stringify(converted, null, 2) + "\n"),
    writeFile(resolve(outDir, "suno-prompts.csv"), toCsv(converted))
  ]);
  console.log(`Created ${converted.prompts.length} original prompt briefs in ${outDir}`);
}
