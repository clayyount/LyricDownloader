let downloadEnabled = false;

chrome.storage.local.get('extensionEnabled', ({ extensionEnabled }) => {
  downloadEnabled = extensionEnabled === true;
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.extensionEnabled !== undefined) {
    downloadEnabled = changes.extensionEnabled.newValue === true;
  }
});

window.addEventListener("AppleMusic_TTML_Found", (event) => {
  if (!downloadEnabled) return;

  const ttmlData = event.detail.ttml;
  const songName = (event.detail.name || event.detail.id || "lyrics").replace(/[/\\?%*:|"<>]/g, '-');

  const blob = new Blob([ttmlData], { type: 'application/ttml+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `${songName}.ttml`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});
