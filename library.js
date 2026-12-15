import { getAllSongs, saveSong, deleteSong, clearSongs } from "./db.js";
import { playSong } from "./player.js";

let songs = [];
let elements = {};
let onChange = () => {};

export function initLibrary({ filePicker, list, recent, search, sort, count, empty, homeEmpty, toast, changed }) {
  elements = { filePicker, list, recent, search, sort, count, empty, homeEmpty, toast };
  onChange = changed || (() => {});
  filePicker.addEventListener("change", async event => {
    await importFiles([...event.target.files]);
    event.target.value = "";
  });
  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  refreshLibrary();
}
export async function refreshLibrary() {
  songs = await getAllSongs();
  songs.sort((a,b) => b.dateAdded - a.dateAdded);
  render();
  renderRecent();
  onChange(songs);
  return songs;
}
export function getSongs() { return songs; }
export async function importFiles(files) {
  const audioFiles = files.filter(file => file.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name));
  if (!audioFiles.length) { elements.toast("No supported audio files selected."); return; }
  let added = 0;
  for (const file of audioFiles) {
    try {
      const title = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Unknown title";
      const song = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        title, artist: "Unknown artist", album: "Unknown album",
        duration: 0, dateAdded: Date.now(), favorite: false, blob: file,
        mimeType: file.type || "audio/mpeg", size: file.size
      };
      await saveSong(song);
      added++;
    } catch (error) {
      elements.toast(error?.name === "QuotaExceededError" ? "Device storage is full. Remove downloads and try again." : "A file could not be imported.");
    }
  }
  await refreshLibrary();
  elements.toast(`${added} song${added === 1 ? "" : "s"} imported.`);
}
function safeText(value) { return String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char])); }
function row(song) {
  return `<div class="song-row" data-song="${safeText(song.id)}"><div class="song-art">♫</div><div class="song-details"><strong>${safeText(song.title)}</strong><span>${safeText(song.artist || "Unknown artist")}</span></div><button class="song-more" data-action="favorite" title="Favorite">${song.favorite ? "♥" : "♡"}</button><button class="song-more" data-action="delete" title="Delete">⋯</button></div>`;
}
function render() {
  const query = elements.search.value.trim().toLowerCase();
  const sort = elements.sort.value;
  let filtered = songs.filter(s => `${s.title} ${s.artist} ${s.album}`.toLowerCase().includes(query));
  if (sort === "title") filtered.sort((a,b) => a.title.localeCompare(b.title));
  if (sort === "artist") filtered.sort((a,b) => (a.artist || "").localeCompare(b.artist || ""));
  if (sort === "added") filtered.sort((a,b) => b.dateAdded - a.dateAdded);
  elements.list.innerHTML = filtered.map(row).join("");
  elements.count.textContent = `${filtered.length} song${filtered.length === 1 ? "" : "s"}`;
  elements.empty.hidden = filtered.length > 0;
  elements.list.hidden = filtered.length === 0;
  elements.homeEmpty.hidden = songs.length > 0;
}
function renderRecent() {
  elements.recent.innerHTML = songs.slice(0,4).map(row).join("");
  elements.recent.hidden = songs.length === 0;
}
export async function handleSongAction(event) {
  const button = event.target.closest("[data-action]");
  const rowEl = event.target.closest("[data-song]");
  if (!rowEl) return;
  const song = songs.find(s => s.id === rowEl.dataset.song);
  if (!song) return;
  if (button?.dataset.action === "favorite") {
    song.favorite = !song.favorite;
    await saveSong(song); await refreshLibrary();
    elements.toast(song.favorite ? "Added to favorites." : "Removed from favorites.");
  } else if (button?.dataset.action === "delete") {
    if (confirm(`Delete "${song.title}" from this device?`)) {
      await deleteSong(song.id); await refreshLibrary(); elements.toast("Song deleted.");
    }
  } else {
    await playSong(song, songs);
  }
}
export async function deleteAllSongs() {
  await clearSongs();
  await refreshLibrary();
}
