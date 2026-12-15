import { storageEstimate } from "./db.js";
import { deleteAllSongs } from "./library.js";

let installPrompt = null;
export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    const button = document.querySelector("#installBtn");
    if (button) button.disabled = false;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    const button = document.querySelector("#installBtn");
    if (button) { button.disabled = true; button.textContent = "Installed"; }
  });
}
export function initSettings({ toast }) {
  const install = document.querySelector("#installBtn");
  install.addEventListener("click", async () => {
    if (!installPrompt) { toast("Use your browser menu and choose 'Add to Home screen' if installation is available."); return; }
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    install.disabled = true;
  });
  document.querySelector("#refreshStorage").addEventListener("click", updateStorage);
  document.querySelector("#deleteAll").addEventListener("click", async () => {
    if (confirm("Delete every imported song stored by Elite Music on this device? This cannot be undone.")) {
      await deleteAllSongs();
      toast("All offline songs deleted.");
      updateStorage();
    }
  });
  updateStorage();
}
export async function updateStorage() {
  const text = document.querySelector("#storageText");
  const bar = document.querySelector("#storageBar");
  try {
    const estimate = await storageEstimate();
    if (!estimate || !estimate.quota) { text.textContent = "Storage details are not available in this browser."; bar.style.width = "0%"; return; }
    const used = estimate.usage || 0;
    const quota = estimate.quota;
    const pct = Math.min(100, used / quota * 100);
    text.textContent = `${formatBytes(used)} used · ${formatBytes(quota)} estimated available quota`;
    bar.style.width = `${pct}%`;
  } catch { text.textContent = "Could not read storage information."; }
}
function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B","KB","MB","GB"];
  const index = Math.min(Math.floor(Math.log(bytes)/Math.log(1024)),3);
  return `${(bytes/Math.pow(1024,index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}
