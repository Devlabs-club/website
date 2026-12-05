import { toBlob } from 'html-to-image';

let fontCss: Promise<string> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function displayCss() {
  if (!fontCss) {
    fontCss = (async () => {
      try {
        const cssRes = await fetch(
          'https://fonts.googleapis.com/css2?family=Anton&family=Space+Grotesk:wght@500;600&display=swap'
        );
        if (!cssRes.ok) throw new Error('css');
        let css = await cssRes.text();
        const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((match) => match[1].replace(/["']/g, ''));
        for (const url of urls) {
          const font = await fetch(url);
          if (!font.ok) continue;
          const b64 = arrayBufferToBase64(await font.arrayBuffer());
          const format = url.includes('woff2') ? 'woff2' : 'woff';
          css = css.split(url).join(`data:font/${format};base64,${b64}`);
        }
        return css;
      } catch {
        return ' ';
      }
    })();
  }
  return fontCss;
}

export async function exportPosterBlob(node: HTMLElement) {
  const width = node.getBoundingClientRect().width || 360;
  const pixelRatio = Math.min(3, Math.max(2, 1080 / width));
  const fontEmbedCSS = await displayCss();
  return toBlob(node, {
    pixelRatio,
    cacheBust: true,
    fontEmbedCSS: fontEmbedCSS || ' ',
    backgroundColor: node.dataset.exportBg || '#000000',
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
