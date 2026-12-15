import { initLibrary, handleSongAction, getSongs, refreshLibrary } from "./library.js";
import { initPlayer, togglePlay, next, previous, seek, setVolume, toggleShuffle, cycleRepeat, getCurrentSong, isPlaying, getRepeat, isShuffle, toggleFavorite, getQueue } from "./player.js";
import { initPlaylists, createPlaylist } from "./playlists.js";
import { initSettings, captureInstallPrompt } from "./settings.js";

const $ = selector => document.querySelector(selector);
const toastEl = $("#toast");
let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}
function navigate(name) {
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("active", view.id === `view-${name}`));
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.nav === name));
  if (name === "library") refreshLibrary();
}
document.querySelectorAll("[data-nav]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.nav)));
$("#settingsTop").addEventListener("click", () => navigate("settings"));

const filePicker = $("#filePicker");
function chooseFiles() { filePicker.click(); }
$("#importTop").addEventListener("click", chooseFiles);
$("#heroImport").addEventListener("click", chooseFiles);
$("#libraryImport").addEventListener("click", chooseFiles);

initPlayer({
  toast,
  track: song => {
    const hasSong = !!song;
    $("#nowPlaying").hidden = !hasSong;
    if (!hasSong) return;
    $("#miniTitle").textContent = song.title;
    $("#miniArtist").textContent = song.artist || "Unknown artist";
    $("#playerTitle").textContent = song.title;
    $("#playerArtist").textContent = song.artist || "Unknown artist";
    $("#miniArt").textContent = $("#largeArt").textContent = "♫";
    $("#favoriteCurrent").textContent = song.favorite ? "♥" : "♡";
    $("#favoriteCurrent").dataset.active = song.favorite ? "true" : "false";
  },
  playState: playing => {
    $("#miniPlay").textContent = $("#mainPlay").textContent = playing ? "Ⅱ" : "▶";
  },
  progress: (current, duration) => {
    $("#seekBar").max = Math.max(1, Math.floor(duration * 10));
    $("#seekBar").value = Math.floor(current * 10);
    $("#currentTime").textContent = formatTime(current);
    $("#totalTime").textContent = formatTime(duration);
  },
  mode: ({shuffle, repeat}) => {
    $("#shuffleBtn").style.color = shuffle ? "var(--accent)" : "";
    $("#repeatBtn").style.color = repeat !== "off" ? "var(--accent)" : "";
    $("#repeatBtn").textContent = repeat === "one" ? "↻¹" : "↻";
  },
  favorite: active => $("#favoriteCurrent").textContent = active ? "♥" : "♡"
});

function formatTime(value) {
  if (!Number.isFinite(value)) return "0:00";
  const mins = Math.floor(value / 60);
  const secs = Math.floor(value % 60).toString().padStart(2,"0");
  return `${mins}:${secs}`;
}
$("#miniPlay").addEventListener("click", togglePlay);
$("#mainPlay").addEventListener("click", togglePlay);
$("#previousBtn").addEventListener("click", previous);
$("#nextBtn").addEventListener("click", next);
$("#seekBar").addEventListener("input", e => seek(Number(e.target.value) / 10));
$("#volumeBar").addEventListener("input", e => setVolume(e.target.value));
$("#shuffleBtn").addEventListener("click", toggleShuffle);
$("#repeatBtn").addEventListener("click", cycleRepeat);
$("#favoriteCurrent").addEventListener("click", toggleFavorite);
$("#expandPlayer").addEventListener("click", () => $("#playerOverlay").hidden = false);
$("#nowPlaying").addEventListener("click", e => { if (!e.target.closest("button")) $("#playerOverlay").hidden = false; });
$("#closePlayer").addEventListener("click", () => $("#playerOverlay").hidden = true);
$("#queueToggle").addEventListener("click", () => {
  const panel = $("#queuePanel");
  panel.hidden = !panel.hidden;
  const queue = getQueue();
  $("#queueList").innerHTML = queue.map(s => `<div class="song-row"><div class="song-art">♫</div><div class="song-details"><strong>${escapeHTML(s.title)}</strong><span>${escapeHTML(s.artist || "Unknown artist")}</span></div></div>`).join("");
});
function escapeHTML(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }

const list = $("#libraryList");
const recent = $("#recentList");
initLibrary({
  filePicker, list, recent, search: $("#librarySearch"), sort: $("#sortSongs"),
  count: $("#libraryCount"), empty: $("#libraryEmpty"), homeEmpty: $("#homeEmpty"),
  toast, changed: () => {}
});
list.addEventListener("click", handleSongAction);
recent.addEventListener("click", handleSongAction);

initPlaylists({ grid: $("#playlistGrid"), emptyState: $("#playlistEmpty"), detail: $("#playlistDetail"), toastFn: toast });
$("#createPlaylist").addEventListener("click", createPlaylist);
captureInstallPrompt();
initSettings({ toast });

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => toast("Offline setup could not be registered in this browser.")));
}
