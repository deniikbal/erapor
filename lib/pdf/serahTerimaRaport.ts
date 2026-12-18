import type { jsPDF } from 'jspdf';
import { setDejaVuFont } from './optimizedFontLoader';
import { drawKopSekolah, getKopSekolahDataUrl } from './kopSekolah';
import type { MarginSettings } from './nilaiRaporTable';

export interface SerahTerimaRaportData {
    namaSekolah: string;
    alamatSekolah?: string;
    kelas: string;
    semester?: string;
    siswa: { nm_siswa: string }[];
}

const HEADER_HEIGHT = 8;
const MIN_ROW_HEIGHT = 8;
const MIN_COMPACT_ROW_HEIGHT = 5;

export async function generateSerahTerimaRaport(
    doc: jsPDF,
    data: SerahTerimaRaportData,
    margins: MarginSettings
): Promise<void> {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const left = margins.margin_left;
    const contentWidth = pageWidth - margins.margin_left - margins.margin_right;
    const bottom = pageHeight - margins.margin_bottom;

    const colNo = 14;
    const colTanggal = 27;
    const colTtd = 65;
    const colNama = contentWidth - colNo - colTanggal - colTtd;
    const namaX = left + colNo;
    const tanggalX = namaX + colNama;
    const ttdX = tanggalX + colTanggal;

    const drawTableHeader = (y: number): number => {
        doc.setFillColor(240, 240, 240);
        doc.rect(left, y, contentWidth, HEADER_HEIGHT, 'F');
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.2);
        doc.rect(left, y, contentWidth, HEADER_HEIGHT);
        doc.line(namaX, y, namaX, y + HEADER_HEIGHT);
        doc.line(tanggalX, y, tanggalX, y + HEADER_HEIGHT);
        doc.line(ttdX, y, ttdX, y + HEADER_HEIGHT);

        doc.setFontSize(9);
        doc.text('No', left + colNo / 2, y + 5.5, { align: 'center' });
        doc.text('Nama Lengkap', namaX + 2, y + 5.5);
        doc.text('Tanggal', tanggalX + colTanggal / 2, y + 5.5, { align: 'center' });
        doc.text('Tanda Tangan', ttdX + colTtd / 2, y + 5.5, { align: 'center' });
        return y + HEADER_HEIGHT;
    };

    const kopSekolah = await getKopSekolahDataUrl();

    const drawPageHeader = async (startY: number): Promise<number> => {
        let y = startY;

        if (kopSekolah) {
            y = await drawKopSekolah(doc, kopSekolah, margins, y);
        } else {
            await setDejaVuFont(doc, 'bold');
            doc.setFontSize(14);
            doc.text(data.namaSekolah, left + contentWidth / 2, y, { align: 'center' });
            y += 6;

            if (data.alamatSekolah) {
                await setDejaVuFont(doc, 'normal');
                doc.setFontSize(9);
                doc.text(data.alamatSekolah, left + contentWidth / 2, y, { align: 'center' });
                y += 5;
            }
        }

        await setDejaVuFont(doc, 'bold');
        doc.setFontSize(12);
        doc.text('DAFTAR SERAH TERIMA PENGAMBILAN RAPOR', left + contentWidth / 2, y, { align: 'center' });
        y += 6;

        const info: string[] = [];
        if (data.semester) info.push(`Semester: ${data.semester}`);
        if (info.length > 0) {
            await setDejaVuFont(doc, 'normal');
            doc.setFontSize(9);
            doc.text(info.join('    '), left + contentWidth / 2, y, { align: 'center' });
            y += 5;
        }

        await setDejaVuFont(doc, 'bold');
        return drawTableHeader(y);
    };

    let y = await drawPageHeader(margins.margin_top);

    await setDejaVuFont(doc, 'normal');
    doc.setFontSize(9);

    const prepared = data.siswa.map((siswa) => {
        const lines = doc.splitTextToSize(siswa.nm_siswa || '-', colNama - 4) as string[];
        return { lines, minHeight: lines.length > 1 ? lines.length * 4.5 + 3 : 0 };
    });

    const availableForRows = Math.max(0, bottom - y - 0.5);
    let baseRowHeight = prepared.length > 0
        ? Math.min(MIN_ROW_HEIGHT, Math.max(MIN_COMPACT_ROW_HEIGHT, availableForRows / prepared.length))
        : MIN_ROW_HEIGHT;

    const totalHeightAt = (rowHeight: number) =>
        prepared.reduce((sum, row) => sum + Math.max(rowHeight, row.minHeight), 0);
    while (baseRowHeight > MIN_COMPACT_ROW_HEIGHT && totalHeightAt(baseRowHeight) > availableForRows) {
        baseRowHeight = Math.max(MIN_COMPACT_ROW_HEIGHT, baseRowHeight - 0.05);
    }

    for (let index = 0; index < prepared.length; index++) {
        const { lines, minHeight } = prepared[index];
        const rowHeight = Math.max(baseRowHeight, minHeight);

        if (y + rowHeight > bottom) {
            doc.setLineWidth(0.2);
            doc.line(ttdX, y, left + contentWidth, y);
            doc.addPage();
            y = await drawPageHeader(margins.margin_top);
            await setDejaVuFont(doc, 'normal');
            doc.setFontSize(9);
        }

        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.2);
        doc.rect(left, y, ttdX - left, rowHeight);
        doc.line(namaX, y, namaX, y + rowHeight);
        doc.line(tanggalX, y, tanggalX, y + rowHeight);
        doc.line(left + contentWidth, y, left + contentWidth, y + rowHeight);

        doc.text(String(index + 1), left + colNo / 2, y + rowHeight / 2 + 1.3, { align: 'center' });
        doc.text(lines, namaX + 2, lines.length === 1 ? y + rowHeight / 2 + 1.3 : y + 4.5);

        const ttdCenterY = y + rowHeight / 2;
        const ttdBaselineY = ttdCenterY + 1.3;
        const halfTtd = colTtd / 2;
        const isLeft = index % 2 === 0;
        const numberX = isLeft ? ttdX + 1.5 : ttdX + halfTtd + 1.5;
        const lineStartX = numberX + 4;
        const lineEndX = isLeft ? ttdX + halfTtd - 1 : ttdX + colTtd - 1.5;

        doc.text(String(index + 1), numberX, ttdBaselineY);
        doc.setLineWidth(0.25);
        doc.setLineDashPattern([0.3, 0.7], 0);
        doc.line(lineStartX, ttdBaselineY, lineEndX, ttdBaselineY);
        doc.setLineDashPattern([], 0);

        y += rowHeight;
    }

    doc.setLineWidth(0.2);
    doc.line(ttdX, y, left + contentWidth, y);
}
