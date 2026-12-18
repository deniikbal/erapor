import type { jsPDF } from 'jspdf';
import { getBase64Image } from './helpers';
import type { MarginSettings } from './nilaiRaporTable';

let cachedPromise: Promise<string | null> | null = null;

export function clearKopSekolahCache(): void {
    cachedPromise = null;
}

async function loadImageDataUrl(url: string): Promise<string | null> {
    const response = await fetch(url);
    if (!response.ok) return null;

    const blob = await response.blob();
    if (blob.type !== 'image/png' && blob.type !== 'image/jpeg') {
        return getBase64Image(url, 1600, 0.85);
    }

    return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
    });
}

export function getKopSekolahDataUrl(): Promise<string | null> {
    if (!cachedPromise) {
        cachedPromise = (async () => {
            try {
                let path: string | null = null;
                try {
                    const response = await fetch('/api/logo');
                    if (response.ok) {
                        const data = await response.json();
                        path = data?.logo?.kop_sekolah || null;
                    }
                } catch (error) {
                    console.warn('Gagal memeriksa data kop sekolah:', error);
                }

                const url = path
                    ? (String(path).startsWith('/') || String(path).startsWith('data:') ? String(path) : `/${path}`)
                    : '/kopsurat.png';
                return await loadImageDataUrl(url);
            } catch (error) {
                console.warn('Gagal memuat kop sekolah:', error);
                return null;
            }
        })();
    }

    return cachedPromise;
}

export async function drawKopSekolah(
    doc: jsPDF,
    dataUrl: string,
    margins: MarginSettings,
    startY: number
): Promise<number> {
    try {
        const props = doc.getImageProperties(dataUrl);
        const maxWidth = doc.internal.pageSize.getWidth() - margins.margin_left - margins.margin_right;
        const maxHeight = 45;

        let width = maxWidth;
        let height = width * (props.height / props.width);
        if (height > maxHeight) {
            height = maxHeight;
            width = height * (props.width / props.height);
        }

        const x = margins.margin_left + (maxWidth - width) / 2;
        const format = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        const kopY = Math.max(5, startY - 4);
        doc.addImage(dataUrl, format, x, kopY, width, height);
        return kopY + height + 4;
    } catch (error) {
        console.warn('Gagal menggambar kop sekolah:', error);
        return startY;
    }
}
