import { getSong, saveSong } from "./db.js";

const audio = new Audio();
audio.preload = "metadata";
audio.volume = 0.8;
let queue = [];
let currentIndex = -1;
let shuffle = false;
let repeat = "off";
let currentSong = null;
let callbacks = {};
let objectUrl = null;

export function initPlayer(handlers = {}) {
  callbacks = handlers;
  audio.addEventListener("timeupdate", () => callbacks.progress?.(audio.currentTime, audio.duration || 0));
  audio.addEventListener("loadedmetadata", () => callbacks.progress?.(audio.currentTime, audio.duration || 0));
  audio.addEventListener("play", () => callbacks.playState?.(true));
  audio.addEventListener("pause", () => callbacks.playState?.(false));
  audio.addEventListener("ended", onEnded);
  audio.addEventListener("error", () => {
    callbacks.toast?.("This audio file could not be played.");
    callbacks.playState?.(false);
  });
  audio.addEventListener("volumechange", () => callbacks.volume?.(audio.volume));
}

export function getCurrentSong() { return currentSong; }
export function getQueue() { return queue; }
export function isPlaying() { return !audio.paused; }
export function getRepeat() { return repeat; }
export function isShuffle() { return shuffle; }

export async function setQueue(songs, startId = null) {
  queue = [...songs];
  currentIndex = startId ? queue.findIndex(s => s.id === startId) : (queue.length ? 0 : -1);
  if (currentIndex >= 0) await loadCurrent(true);
  else stop();
}
export async function playSong(song, songs = null) {
  if (songs) queue = [...songs];
  const index = queue.findIndex(item => item.id === song.id);
  if (index >= 0) currentIndex = index;
  else { queue = [song]; currentIndex = 0; }
  await loadCurrent(true);
}
async function loadCurrent(autoplay) {
  if (currentIndex < 0 || currentIndex >= queue.length) return;
  currentSong = await getSong(queue[currentIndex].id);
  if (!currentSong?.blob) { callbacks.toast?.("Song file is missing from local storage."); return; }
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(currentSong.blob);
  audio.src = objectUrl;
  callbacks.track?.(currentSong);
  updateMediaSession();
  if (autoplay) {
    try { await audio.play(); }
    catch { callbacks.toast?.("Playback was blocked. Tap play to start the song."); }
  }
}
export function togglePlay() {
  if (!audio.src && queue.length) { loadCurrent(true); return; }
  if (audio.paused) audio.play().catch(() => callbacks.toast?.("Unable to start playback."));
  else audio.pause();
}
export function pause() { audio.pause(); }
export function stop() { audio.pause(); audio.removeAttribute("src"); audio.load(); currentSong = null; callbacks.track?.(null); }
export async function next() {
  if (!queue.length) return;
  if (shuffle && queue.length > 1) {
    let nextIndex = currentIndex;
    while (nextIndex === currentIndex) nextIndex = Math.floor(Math.random() * queue.length);
    currentIndex = nextIndex;
  } else currentIndex = (currentIndex + 1) % queue.length;
  await loadCurrent(true);
}
export async function previous() {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  if (!queue.length) return;
  currentIndex = (currentIndex - 1 + queue.length) % queue.length;
  await loadCurrent(true);
}
function onEnded() {
  if (repeat === "one") { audio.currentTime = 0; audio.play().catch(() => {}); }
  else if (currentIndex < queue.length - 1 || repeat === "all") next();
  else callbacks.playState?.(false);
}
export function seek(value) { if (Number.isFinite(audio.duration)) audio.currentTime = Math.max(0, Math.min(audio.duration, Number(value))); }
export function setVolume(value) { audio.volume = Math.max(0, Math.min(1, Number(value))); audio.muted = audio.volume === 0; }
export function toggleMute() { audio.muted = !audio.muted; return audio.muted; }
export function toggleShuffle() { shuffle = !shuffle; callbacks.mode?.({shuffle, repeat}); return shuffle; }
export function cycleRepeat() { repeat = repeat === "off" ? "all" : repeat === "all" ? "one" : "off"; callbacks.mode?.({shuffle, repeat}); return repeat; }
export async function toggleFavorite() {
  if (!currentSong) return false;
  currentSong.favorite = !currentSong.favorite;
  await saveSong(currentSong);
  callbacks.favorite?.(currentSong.favorite);
  return currentSong.favorite;
}
function updateMediaSession() {
  if (!("mediaSession" in navigator) || !currentSong) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentSong.title || "Unknown title",
      artist: currentSong.artist || "Unknown artist",
      album: currentSong.album || "Elite Music"
    });
    navigator.mediaSession.setActionHandler("play", () => audio.play());
    navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    navigator.mediaSession.setActionHandler("previoustrack", previous);
    navigator.mediaSession.setActionHandler("nexttrack", next);
    navigator.mediaSession.setActionHandler("seekto", details => { if (details.seekTime != null) audio.currentTime = details.seekTime; });
  } catch {}
}
