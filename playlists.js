import { getAllPlaylists, savePlaylist, deletePlaylist, getAllSongs } from "./db.js";
import { playSong, setQueue } from "./player.js";

let root, empty, toast, songs = [], playlists = [];
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
export async function initPlaylists({ grid, emptyState, detail, toastFn }) {
  root = { grid, emptyState, detail }; toast = toastFn;
  await refreshPlaylists();
  grid.addEventListener("click", async e => {
    const card = e.target.closest("[data-playlist]");
    if (card) openPlaylist(card.dataset.playlist);
  });
}
export async function refreshPlaylists() {
  playlists = await getAllPlaylists();
  songs = await getAllSongs();
  root.grid.innerHTML = playlists.map(p => `<button class="playlist-card" data-playlist="${esc(p.id)}"><div class="playlist-art">♫</div><strong>${esc(p.name)}</strong><span>${p.songIds.length} songs</span></button>`).join("");
  root.emptyState.hidden = playlists.length > 0;
}
export async function createPlaylist() {
  const name = prompt("Name your playlist:");
  if (!name?.trim()) return;
  await savePlaylist({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name: name.trim().slice(0,60), songIds: [], dateAdded: Date.now() });
  await refreshPlaylists(); toast("Playlist created.");
}
async function openPlaylist(id) {
  const playlist = playlists.find(p => p.id === id);
  if (!playlist) return;
  const playlistSongs = playlist.songIds.map(id => songs.find(s => s.id === id)).filter(Boolean);
  root.detail.hidden = false;
  root.detail.innerHTML = `<div class="section-head"><div><div class="eyebrow">YOUR COLLECTION</div><h2>${esc(playlist.name)}</h2></div><button class="text-btn" id="closePlaylist">Close</button></div><p class="muted-small">${playlistSongs.length} songs</p><div class="song-list">${playlistSongs.map(s => `<div class="song-row" data-track="${esc(s.id)}"><div class="song-art">♫</div><div class="song-details"><strong>${esc(s.title)}</strong><span>${esc(s.artist)}</span></div><button class="song-more" data-remove="${esc(s.id)}">−</button></div>`).join("")}</div><button class="primary-btn" id="playPlaylist">▶ Play playlist</button> <button class="outline-btn" id="addToPlaylist">＋ Add songs</button> <button class="danger-btn" id="renamePlaylist">Rename</button> <button class="danger-btn" id="deletePlaylist">Delete playlist</button>`;
  root.detail.scrollIntoView({behavior:"smooth",block:"start"});
  root.detail.querySelector("#closePlaylist").onclick = () => root.detail.hidden = true;
  root.detail.querySelector("#playPlaylist").onclick = () => setQueue(playlistSongs);
  root.detail.querySelector("#addToPlaylist").onclick = async () => {
    const available = songs.filter(s => !playlist.songIds.includes(s.id));
    if (!available.length) { toast("No more songs available to add."); return; }
    const choices = available.map((s,i) => `${i+1}. ${s.title}`).join("\n");
    const answer = prompt(`Enter song numbers separated by commas:\n${choices}`);
    if (!answer) return;
    answer.split(",").map(x => Number(x.trim())-1).filter(i => Number.isInteger(i) && available[i]).forEach(i => playlist.songIds.push(available[i].id));
    await savePlaylist(playlist); await refreshPlaylists(); openPlaylist(id);
  };
  root.detail.querySelector("#renamePlaylist").onclick = async () => {
    const name = prompt("New playlist name:", playlist.name);
    if (name?.trim()) { playlist.name = name.trim().slice(0,60); await savePlaylist(playlist); await refreshPlaylists(); openPlaylist(id); }
  };
  root.detail.querySelector("#deletePlaylist").onclick = async () => {
    if (confirm(`Delete playlist "${playlist.name}"?`)) { await deletePlaylist(id); root.detail.hidden = true; await refreshPlaylists(); toast("Playlist deleted."); }
  };
  root.detail.querySelectorAll("[data-remove]").forEach(btn => btn.onclick = async () => {
    playlist.songIds = playlist.songIds.filter(songId => songId !== btn.dataset.remove);
    await savePlaylist(playlist); await refreshPlaylists(); openPlaylist(id);
  });
  root.detail.querySelectorAll("[data-track]").forEach(el => el.onclick = () => {
    const song = playlistSongs.find(s => s.id === el.dataset.track);
    if (song) playSong(song, playlistSongs);
  });
}
