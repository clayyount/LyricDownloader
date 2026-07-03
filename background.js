function setIcon(enabled) {
  const size = 128;
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = enabled ? '#fc3c44' : '#888888';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${size * 0.52}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', size / 2, size / 2 + size * 0.04);

  chrome.action.setIcon({ imageData: ctx.getImageData(0, 0, size, size) });
}

function refreshIcon() {
  chrome.storage.local.get(['extensionEnabled', 'spotifyEnabled'], ({ extensionEnabled, spotifyEnabled }) => {
    setIcon(extensionEnabled === true || spotifyEnabled === true);
  });
}

refreshIcon();

chrome.storage.onChanged.addListener((changes) => {
  if (changes.extensionEnabled !== undefined || changes.spotifyEnabled !== undefined) {
    refreshIcon();
  }
});
