// @ts-check

/** @param {string} value */
export function parseSpotifyPlaylistId(value) {
  const input = String(value).trim();
  const uri = input.match(/^spotify:playlist:([A-Za-z0-9]+)$/);
  if (uri) return uri[1];
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new TypeError("Use a canonical open.spotify.com/playlist URL or spotify:playlist URI");
  }
  if (url.hostname !== "open.spotify.com") {
    throw new TypeError("Short/app links must first be opened in Spotify and copied as a canonical playlist URL");
  }
  const match = url.pathname.match(/^\/playlist\/([A-Za-z0-9]+)/);
  if (!match) throw new TypeError("The URL is not a Spotify playlist URL");
  return match[1];
}

/** @param {string} clientId @param {string} clientSecret */
async function getAccessToken(clientId, clientSecret) {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "content-type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });
  if (!response.ok) throw new Error(`Spotify token request failed (${response.status})`);
  const body = await response.json();
  return body.access_token;
}

/** @param {string} playlistValue @param {{clientId: string, clientSecret: string}} credentials */
export async function fetchSpotifyPlaylist(playlistValue, credentials) {
  const playlistId = parseSpotifyPlaylistId(playlistValue);
  const token = await getAccessToken(credentials.clientId, credentials.clientSecret);
  const headers = { authorization: `Bearer ${token}` };
  const detailsResponse = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}?fields=name`, { headers });
  if (!detailsResponse.ok) throw new Error(`Spotify playlist request failed (${detailsResponse.status})`);
  const details = await detailsResponse.json();

  const tracks = [];
  let next = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100&fields=items(track(name,artists(name),album(name),duration_ms,is_local)),next`;
  while (next) {
    const response = await fetch(next, { headers });
    if (!response.ok) throw new Error(`Spotify tracks request failed (${response.status})`);
    const page = await response.json();
    for (const item of page.items ?? []) {
      const track = item.track;
      if (!track || track.is_local) continue;
      tracks.push({
        title: track.name,
        artists: (track.artists ?? []).map((artist) => artist.name),
        album: track.album?.name,
        durationMs: track.duration_ms
      });
    }
    next = page.next;
  }
  return { name: details.name, tracks };
}
