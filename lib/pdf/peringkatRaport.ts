import type { jsPDF } from 'jspdf';
import { setDejaVuFont } from './optimizedFontLoader';
import { drawKopSekolah, getKopSekolahDataUrl } from './kopSekolah';
import type { MarginSettings } from './nilaiRaporTable';

export interface PeringkatSiswaRow {
    nm_siswa: string;
    total: number;
    average: number;
    rank: number;
}

export interface PeringkatRaportData {
    namaSekolah: string;
    alamatSekolah?: string;
    kelas: string;
    semester?: string;
    siswa: PeringkatSiswaRow[];
    signature: {
        tempat?: string;
        tanggal?: string;
        namaWaliKelas?: string;
        nipWaliKelas?: string;
    };
}

export async function generatePeringkatRaport(
    doc: jsPDF,
    data: PeringkatRaportData,
    margins: MarginSettings = { margin_top: 20, margin_bottom: 20, margin_left: 20, margin_right: 20 }
): Promise<void> {
    const pageWidth = doc.internal.pageSize.getWidth();
    const left = margins.margin_left;
    const contentWidth = pageWidth - margins.margin_left - margins.margin_right;

    const colNo = 14;
    const colTotal = 24;
    const colRata = 30;
    const colRank = 30;
    const colNama = contentWidth - colNo - colTotal - colRata - colRank;
    const namaX = left + colNo;
    const totalX = namaX + colNama;
    const rataX = totalX + colTotal;
    const rankX = rataX + colRata;

    let y = margins.margin_top;
    const kopSekolah = await getKopSekolahDataUrl();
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
    doc.text('DAFTAR PERINGKAT 10 BESAR SISWA', left + contentWidth / 2, y, { align: 'center' });
    y += 6;

    const info = [`Kelas: ${data.kelas}`];
    if (data.semester) info.push(`Semester: ${data.semester}`);
    await setDejaVuFont(doc, 'normal');
    doc.setFontSize(9);
    doc.text(info.join('    '), left + contentWidth / 2, y, { align: 'center' });
    y += 5;

    const HEADER_HEIGHT = 8;
    const MIN_ROW_HEIGHT = 8;

    doc.setFillColor(163, 208, 220);
    doc.rect(left, y, contentWidth, HEADER_HEIGHT, 'F');
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);
    doc.rect(left, y, contentWidth, HEADER_HEIGHT);
    doc.line(namaX, y, namaX, y + HEADER_HEIGHT);
    doc.line(totalX, y, totalX, y + HEADER_HEIGHT);
    doc.line(rataX, y, rataX, y + HEADER_HEIGHT);
    doc.line(rankX, y, rankX, y + HEADER_HEIGHT);

    await setDejaVuFont(doc, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 79, 92);
    doc.text('No', left + colNo / 2, y + 5.5, { align: 'center' });
    doc.text('Nama', namaX + 2, y + 5.5);
    doc.text('Total', totalX + colTotal / 2, y + 5.5, { align: 'center' });
    doc.text('Rata-rata', rataX + colRata / 2, y + 5.5, { align: 'center' });
    doc.text('Rangking', rankX + colRank / 2, y + 5.5, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    y += HEADER_HEIGHT;

    const topStudents = data.siswa.filter((siswa) => siswa.rank <= 10);
    await setDejaVuFont(doc, 'normal');
    doc.setFontSize(9);

    topStudents.forEach((siswa, index) => {
        const lines = doc.splitTextToSize(siswa.nm_siswa || '-', colNama - 4) as string[];
        const rowHeight = Math.max(MIN_ROW_HEIGHT, lines.length * 4.5 + 3);

        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.2);
        doc.rect(left, y, contentWidth, rowHeight);
        doc.line(namaX, y, namaX, y + rowHeight);
        doc.line(totalX, y, totalX, y + rowHeight);
        doc.line(rataX, y, rataX, y + rowHeight);
        doc.line(rankX, y, rankX, y + rowHeight);

        const centerY = y + rowHeight / 2 + 1.3;
        doc.text(String(index + 1), left + colNo / 2, centerY, { align: 'center' });
        doc.text(lines, namaX + 2, lines.length === 1 ? centerY : y + 4.5);
        doc.text(String(siswa.total), totalX + colTotal / 2, centerY, { align: 'center' });
        doc.text(siswa.average.toFixed(2), rataX + colRata / 2, centerY, { align: 'center' });
        doc.text(String(siswa.rank), rankX + colRank / 2, centerY, { align: 'center' });

        y += rowHeight;
    });

    // Kolom tanda tangan Wali Kelas (gaya cetak nilai rapor: kolom kanan)
    const col3X = left + (contentWidth / 3) * 2;
    const sigY = y + 10;
    await setDejaVuFont(doc, 'normal');
    doc.setFontSize(10);
    const tempat = data.signature.tempat || 'Bantarujeg';
    const tanggal = data.signature.tanggal || '';
    doc.text(tanggal ? `${tempat}, ${tanggal}` : tempat, col3X, sigY);
    doc.text('Wali Kelas', col3X, sigY + 5);

    await setDejaVuFont(doc, 'bold');
    const namaWali = data.signature.namaWaliKelas || 'Wali Kelas';
    const waliWidth = doc.getTextWidth(namaWali);
    const signY = sigY + 25;
    doc.text(namaWali, col3X, signY);
    doc.setLineWidth(0.3);
    doc.line(col3X, signY + 0.5, col3X + waliWidth, signY + 0.5);

    await setDejaVuFont(doc, 'normal');
    if (data.signature.nipWaliKelas) {
        doc.text(data.signature.nipWaliKelas, col3X, signY + 5);
    }
}
