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

async function gatwickCss() {
  if (!fontCss) {
    fontCss = (async () => {
      try {
        const faces = [
          { weight: '100 350', path: '/fonts/PPGatwick-Ultralight.otf' },
          { weight: '351 900', path: '/fonts/PPGatwick-Bold.otf' },
        ];
        const rules = await Promise.all(
          faces.map(async ({ weight, path }) => {
            const res = await fetch(path);
            if (!res.ok) throw new Error(path);
            const b64 = arrayBufferToBase64(await res.arrayBuffer());
            return `@font-face{font-family:'PP Gatwick';font-weight:${weight};font-style:normal;src:url(data:font/opentype;base64,${b64}) format('opentype');}`;
          })
        );
        return rules.join('\n');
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
  const fontEmbedCSS = await gatwickCss();
  return toBlob(node, {
    pixelRatio,
    cacheBust: true,
    fontEmbedCSS: fontEmbedCSS || ' ',
    backgroundColor: '#FFE14A',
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
