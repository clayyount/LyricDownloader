const toggle = document.getElementById('toggle');
const spotifyToggle = document.getElementById('spotifyToggle');
const spotifyFormat = document.getElementById('spotifyFormat');

chrome.storage.local.get(
  ['extensionEnabled', 'spotifyEnabled', 'spotifyFormat'],
  ({ extensionEnabled, spotifyEnabled, spotifyFormat: fmt }) => {
    toggle.checked = extensionEnabled === true;
    spotifyToggle.checked = spotifyEnabled === true;
    spotifyFormat.value = fmt === 'lrc' ? 'lrc' : 'ttml';
  }
);

toggle.addEventListener('change', () => {
  chrome.storage.local.set({ extensionEnabled: toggle.checked });
});

spotifyToggle.addEventListener('change', () => {
  chrome.storage.local.set({ spotifyEnabled: spotifyToggle.checked });
});

spotifyFormat.addEventListener('change', () => {
  chrome.storage.local.set({ spotifyFormat: spotifyFormat.value });
});
