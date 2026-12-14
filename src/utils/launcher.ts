export function triggerExternalLaunch(url: string): void {
  if (typeof document === 'undefined' || !url) return;
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } catch {
    // Ignore if blocked by browser popup policy; interactive action card remains visible.
  }
}
