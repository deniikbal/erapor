'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { toast } from 'sonner';
import { Download, Check, ChevronsUpDown, Users, BookOpen, Trophy, Loader2, Info, AlertCircle } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth-client';
import { useSemester } from '@/components/providers/semester-context';
import type { User, Kelas } from '@/lib/db';
import ExcelJS from 'exceljs';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    fetchAllSemesters,
    fetchSekolahData,
    buildAllSemesterLegerWorkbook,
    triggerExcelDownload,
    safeFilename,
    type AllSemesterBlock,
} from '@/lib/leger-excel';

interface LegerSummary {
    totalStudents: number;
    totalSubjects: number;
    topStudents: { name: string; sum: number; rank: number; avg: string }[];
    classAvg: string;
    isLoading: boolean;
    hasData: boolean;
    error: string;
}

// Helper to get Excel column letter from index (0 = A, 1 = B, etc.)
function getExcelCol(index: number): string {
    let col = '';
    let n = index;
    while (n >= 0) {
        col = String.fromCharCode(65 + (n % 26)) + col;
        n = Math.floor(n / 26) - 1;
    }
    return col;
}

function KelasPicker({
    id,
    kelas,
    value,
    disabled,
    onChange,
}: {
    id: string;
    kelas: Kelas[];
    value: string;
    disabled?: boolean;
    onChange: (nmKelas: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const selected = kelas.find(k => k.nm_kelas === value);

    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-xs font-medium text-foreground/80">Pilih Kelas</label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        id={id}
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        aria-label="Pilih kelas"
                        disabled={disabled}
                        className="w-full justify-between font-normal"
                    >
                        <span className="truncate">
                            {selected ? `${selected.nm_kelas} (${selected.jumlah_siswa || 0} siswa)` : 'Pilih kelas...'}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" side="bottom" align="start" sideOffset={4}>
                    <Command>
                        <CommandInput placeholder="Cari kelas..." />
                        <CommandList className="max-h-[300px] overflow-y-auto">
                            <CommandEmpty>Kelas tidak ditemukan.</CommandEmpty>
                            <CommandGroup>
                                {kelas.map((k) => (
                                    <CommandItem
                                        key={k.rombongan_belajar_id}
                                        value={k.nm_kelas}
                                        onSelect={() => {
                                            onChange(k.nm_kelas);
                                            setOpen(false);
                                        }}
                                        className="flex cursor-pointer items-center justify-between"
                                    >
                                        <span className="flex items-center">
                                            <Check
                                                className={`mr-2 h-3 w-3 ${value === k.nm_kelas ? 'opacity-100' : 'opacity-0'}`}
                                                aria-hidden="true"
                                            />
                                            <span className="text-xs font-medium">{k.nm_kelas}</span>
                                        </span>
                                        <span className="text-[11px] tabular-nums text-foreground/80">{k.jumlah_siswa || 0}</span>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    );
}

export default function LegerRaporPage() {
    const { activeSemester } = useSemester();
    const [user, setUser] = useState<User | null>(null);
    const [kelasData, setKelasData] = useState<{ kelas: Kelas[] }>({ kelas: [] });
    const [isLoadingKelas, setIsLoadingKelas] = useState(true);
    const [errorKelas, setErrorKelas] = useState('');
    const [selectedKelas, setSelectedKelas] = useState<string>('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isGeneratingAllSemester, setIsGeneratingAllSemester] = useState(false);
    const [allSemesterProgress, setAllSemesterProgress] = useState({ current: 0, total: 0, currentSemester: '' });
    const [summary, setSummary] = useState<LegerSummary>({
        totalStudents: 0,
        totalSubjects: 0,
        topStudents: [],
        classAvg: '0',
        isLoading: false,
        hasData: false,
        error: ''
    });

    useEffect(() => {
        const loadUser = async () => {
            const currentUser = await getCurrentUser();
            setUser(currentUser);
            if (!currentUser) {
                setIsLoadingKelas(false);
                setErrorKelas('Sesi login tidak ditemukan. Masuk kembali untuk melanjutkan.');
            }
        };
        loadUser();
    }, []);

    const fetchKelas = useCallback(async () => {
        setIsLoadingKelas(true);
        setErrorKelas('');
        try {
            const res = await fetch('/api/kelas');
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
            setKelasData(data);
        } catch (error: any) {
            setErrorKelas(error?.message || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
        } finally {
            setIsLoadingKelas(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchKelas();
        }
    }, [user, fetchKelas]);

    // Handle Summary Preview
    useEffect(() => {
        const fetchSummary = async () => {
            const kelasInfo = kelasData.kelas.find(k => k.nm_kelas === selectedKelas);
            if (!kelasInfo) {
                setSummary(prev => ({ ...prev, hasData: false, error: '' }));
                return;
            }

            setSummary(prev => ({ ...prev, isLoading: true, hasData: false, error: '' }));
            try {
                const res = await fetch(`/api/leger?rombongan_belajar_id=${kelasInfo.rombongan_belajar_id}`);
                if (!res.ok) throw new Error('Ringkasan nilai gagal dimuat. Pilih ulang kelas untuk mencoba lagi.');

                const data = await res.json();
                const students = data.students || [];
                const subjects = data.subjects || [];
                const gradeMap = data.grades || {};

                // Calculate Stats
                let totalSum = 0;
                let totalGradesCount = 0;
                const studentSums: { name: string; sum: number; avg: number }[] = [];

                students.forEach((s: any) => {
                    let sSum = 0;
                    let sCount = 0;
                    subjects.forEach((sub: any) => {
                        const g = gradeMap[s.peserta_didik_id]?.[sub.mata_pelajaran_id];
                        if (g !== undefined) {
                            sSum += Number(g);
                            sCount++;
                        }
                    });
                    const sAvg = sCount > 0 ? sSum / sCount : 0;
                    studentSums.push({ name: s.nm_siswa, sum: sSum, avg: sAvg });
                    totalSum += sSum;
                    totalGradesCount += 1;
                });

                // Top 3
                const top3 = [...studentSums]
                    .sort((a, b) => b.sum - a.sum)
                    .slice(0, 3)
                    .map((s, i) => ({
                        name: s.name,
                        sum: s.sum,
                        rank: i + 1,
                        avg: s.avg.toFixed(2)
                    }));

                setSummary({
                    totalStudents: students.length,
                    totalSubjects: subjects.length,
                    topStudents: top3,
                    classAvg: totalGradesCount > 0 ? (totalSum / (totalGradesCount * (subjects.length || 1))).toFixed(2) : '0',
                    isLoading: false,
                    hasData: true,
                    error: ''
                });
            } catch (error: any) {
                setSummary(prev => ({
                    ...prev,
                    isLoading: false,
                    hasData: false,
                    error: error?.message || 'Ringkasan nilai gagal dimuat.'
                }));
            }
        };

        if (selectedKelas) {
            fetchSummary();
        }
    }, [selectedKelas, kelasData.kelas]);

    const handleGenerateExcel = async () => {
        if (!selectedKelas) {
            toast.error('Pilih kelas terlebih dahulu');
            return;
        }

        setIsGenerating(true);

        try {
            // Find selected class info first to get rombongan_belajar_id
            const kelasInfo = kelasData.kelas.find(k => k.nm_kelas === selectedKelas);

            if (!kelasInfo) {
                toast.error('Data kelas tidak ditemukan');
                setIsGenerating(false);
                return;
            }

            // Fetch semester & sekolah data in parallel
            const [semesterRes, sekolahRes] = await Promise.all([
                fetch('/api/semester'),
                fetch('/api/sekolah')
            ]);

            const semesterData = await semesterRes.json();
            const sekolahData = await sekolahRes.json();

            // Fetch BULK Leger Data (Single Request)
            console.log('Fetching bulk leger data for rombel:', kelasInfo.rombongan_belajar_id);
            const legerRes = await fetch(`/api/leger?rombongan_belajar_id=${kelasInfo.rombongan_belajar_id}`);

            if (!legerRes.ok) {
                throw new Error('Gagal mengambil data leger');
            }

            const legerData = await legerRes.json();

            const students = legerData.students || [];
            const allSubjects = legerData.subjects || [];
            const gradeMap = legerData.grades || {};
            const ekskulList = legerData.ekskul || [];
            const ekskulValues = legerData.ekskulValues || {};

            console.log(`Loaded ${students.length} students, ${allSubjects.length} subjects, ${ekskulList.length} ekskul`);

            if (students.length === 0) {
                toast.warning(`Tidak ada data siswa untuk kelas ${selectedKelas}`);
            } else if (allSubjects.length === 0) {
                toast.warning('Tidak ada data mata pelajaran yang memiliki nilai untuk kelas ini');
            }

            // Calculate Statistics (Sum, Avg, Rank)
            const studentStats: Record<string, { sum: number, avg: number, rank: number }> = {};
            const studentSums: { id: string, sum: number }[] = [];

            students.forEach((siswa: any) => {
                let sum = 0;
                let count = 0;

                allSubjects.forEach((subject: any) => {
                    const grade = gradeMap[siswa.peserta_didik_id]?.[subject.mata_pelajaran_id];
                    if (grade !== undefined) {
                        sum += Number(grade);
                        count++;
                    }
                });

                const avg = count > 0 ? sum / count : 0;
                studentStats[siswa.peserta_didik_id] = { sum, avg, rank: 0 };
                studentSums.push({ id: siswa.peserta_didik_id, sum });
            });

            // Calculate Rank (Sort by Sum Descending, handle ties)
            studentSums.sort((a, b) => b.sum - a.sum);

            let currentRank = 0;
            let previousSum: number | null = null;

            studentSums.forEach((item, index) => {
                // If score is different from previous, increment rank
                if (item.sum !== previousSum) {
                    currentRank++;
                    previousSum = item.sum;
                }
                // Otherwise keep the same rank (tied)

                if (studentStats[item.id]) {
                    studentStats[item.id].rank = currentRank;
                }
            });

            // Create workbook
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Leger Nilai');

            // Set column widths - dynamic based on subjects and ekskul
            const columnConfig = [
                { width: 5 },   // NO
                { width: 30 },  // NAMA SISWA
                { width: 12 },  // NISN
                { width: 12 },  // NIS
                ...allSubjects.map(() => ({ width: 7 })), // Subject columns (approx 80px)
                { width: 10 }, // JUMLAH
                { width: 10 }, // RATA-RATA
                { width: 10 }, // RANGKING
                { width: 7 }, // Sakit
                { width: 7 }, // Izin
                { width: 7 },  // Alpa
                ...ekskulList.map(() => ({ width: 8 })) // Ekskul columns
            ];
            worksheet.columns = columnConfig;

            // ROW 1: Title
            const semesterText = semesterData.data?.[0]?.nama_semester || semesterData.semester?.nama_semester || '2025/2026';

            // Calculate last column letter (A=0, D=3, + subjects + 3 (stats) + 3 (attendance) + ekskul)
            const totalCols = 4 + allSubjects.length + 3 + 3 + ekskulList.length;
            const lastColChar = getExcelCol(totalCols - 1);

            worksheet.getCell('A1').value = `LEGER NILAI RAPOR SISWA TAHUN PELAJARAN ${semesterText.toUpperCase()}`;
            worksheet.getCell('A1').font = { bold: true, size: 14 };
            worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
            worksheet.mergeCells(`A1:${lastColChar}1`);

            // ROW 2: School
            worksheet.getCell('A2').value = 'SEKOLAH';
            worksheet.getCell('A2').font = { bold: true };
            worksheet.getCell('C2').value = `: ${sekolahData.sekolah?.nama || '-'}`;

            // ROW 3: Class
            worksheet.getCell('A3').value = 'KELAS';
            worksheet.getCell('A3').font = { bold: true };
            worksheet.getCell('C3').value = `: ${kelasInfo?.nm_kelas || selectedKelas}`;

            // ROWS 4-7: Headers (merged)
            const headers = ['NO', 'NAMA SISWA', 'NISN', 'NIS'];

            // Merge rows 4-7 for each header column
            worksheet.mergeCells('A4:A7');
            worksheet.mergeCells('B4:B7');
            worksheet.mergeCells('C4:C7');
            worksheet.mergeCells('D4:D7');

            // Set header values and styling
            headers.forEach((header, index) => {
                const col = String.fromCharCode(65 + index); // A, B, C, D
                const cell = worksheet.getCell(`${col}4`);
                cell.value = header;
                cell.font = { bold: true };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF99FFD6' }
                };
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };
            });

            // ROW 4: Add "MATA PELAJARAN" header (merged across all subject columns)
            if (allSubjects.length > 0) {
                const startCol = 'E';
                const endCol = getExcelCol(4 + allSubjects.length - 1); // E + count - 1
                worksheet.mergeCells(`${startCol}4:${endCol}4`);
                const mataPelajaranCell = worksheet.getCell('E4');
                mataPelajaranCell.value = 'MATA PELAJARAN';
                mataPelajaranCell.font = { bold: true };
                mataPelajaranCell.alignment = { horizontal: 'center', vertical: 'middle' };
                mataPelajaranCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF99FFD6' }
                };
                mataPelajaranCell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };

                // ROWS 5-7: Add subject names (each column merged vertically)
                allSubjects.forEach((subject: any, index: number) => {
                    const colIdx = 4 + index;
                    const col = getExcelCol(colIdx);

                    // Merge rows 5-7 for this subject column
                    worksheet.mergeCells(`${col}5:${col}7`);

                    const cell = worksheet.getCell(`${col}5`);
                    cell.value = subject.nm_ringkas || subject.nm_mapel || subject.nm_lokal || 'Mapel';
                    cell.font = { bold: true, size: 9 };
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF99FFD6' }
                    };
                    cell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });
            }

            // ADD SUMMARY COLUMNS (Sum, Avg, Rank)
            const statsStartIdx = 4 + allSubjects.length;
            const statsHeaders = ['JUMLAH', 'RATA-RATA', 'RANGKING'];

            // Row 4: Header Group "WALI KELAS"
            const startStatsCol = getExcelCol(statsStartIdx);
            const endStatsCol = getExcelCol(statsStartIdx + 2);
            worksheet.mergeCells(`${startStatsCol}4:${endStatsCol}4`);
            const statsGroupHeader = worksheet.getCell(`${startStatsCol}4`);
            statsGroupHeader.value = 'WALI KELAS';
            statsGroupHeader.font = { bold: true };
            statsGroupHeader.alignment = { horizontal: 'center', vertical: 'middle' };
            statsGroupHeader.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF99FFD6' }
            };
            statsGroupHeader.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

            // Row 5-7: Sub Headers
            statsHeaders.forEach((header, idx) => {
                const col = getExcelCol(statsStartIdx + idx);
                worksheet.mergeCells(`${col}5:${col}7`);
                const cell = worksheet.getCell(`${col}5`);
                cell.value = header;
                cell.font = { bold: true, size: 9 };
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF99FFD6' }
                };
                cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
            });

            // ADD ATTENDANCE COLUMNS
            const attendanceStartIdx = 4 + allSubjects.length + 3; // +3 for stats
            const startAttCol = getExcelCol(attendanceStartIdx);
            const endAttCol = getExcelCol(attendanceStartIdx + 2); // 3 columns total

            // Merge "KETIDAKHADIRAN" Row 4-6
            worksheet.mergeCells(`${startAttCol}4:${endAttCol}6`);
            const attHeader = worksheet.getCell(`${startAttCol}4`);
            attHeader.value = 'KETIDAKHADIRAN';
            attHeader.font = { bold: true };
            attHeader.alignment = { horizontal: 'center', vertical: 'middle' };
            attHeader.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF99FFD6' }
            };
            attHeader.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

            // Sub-headers Row 7: Sakit, Izin, Alpa
            ['Sakit', 'Izin', 'Alpa'].forEach((label, idx) => {
                const col = getExcelCol(attendanceStartIdx + idx);
                const cell = worksheet.getCell(`${col}7`);
                cell.value = label;
                cell.font = { bold: true };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF99FFD6' }
                };
                cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
            });

            // ADD EXTRACURRICULAR COLUMNS
            if (ekskulList.length > 0) {
                const ekskulStartIdx = attendanceStartIdx + 3; // After attendance
                const startEkskulCol = getExcelCol(ekskulStartIdx);
                const endEkskulCol = getExcelCol(ekskulStartIdx + ekskulList.length - 1);

                // Merge "EKSTRA KURIKULER" Row 4
                worksheet.mergeCells(`${startEkskulCol}4:${endEkskulCol}4`);
                const ekskulHeader = worksheet.getCell(`${startEkskulCol}4`);
                ekskulHeader.value = 'EKSTRA KURIKULER';
                ekskulHeader.font = { bold: true };
                ekskulHeader.alignment = { horizontal: 'center', vertical: 'middle' };
                ekskulHeader.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF99FFD6' }
                };
                ekskulHeader.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

                // Sub-headers Row 5-7: Ekskul names
                ekskulList.forEach((ekskul: any, idx: number) => {
                    const col = getExcelCol(ekskulStartIdx + idx);
                    worksheet.mergeCells(`${col}5:${col}7`);
                    const cell = worksheet.getCell(`${col}5`);
                    cell.value = ekskul.name;
                    cell.font = { bold: true, size: 9 };
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF99FFD6' }
                    };
                    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
                });
            }

            // Add student data starting from row 8
            console.log(`Adding ${students.length} students to Excel`);

            students.forEach((siswa: any, index: number) => {
                const rowNum = 8 + index;
                worksheet.getCell(`A${rowNum}`).value = index + 1;
                worksheet.getCell(`B${rowNum}`).value = siswa.nm_siswa;
                worksheet.getCell(`C${rowNum}`).value = siswa.nisn || '-';
                worksheet.getCell(`D${rowNum}`).value = siswa.nis || '-';

                // Add borders for A-D
                ['A', 'B', 'C', 'D'].forEach(col => {
                    worksheet.getCell(`${col}${rowNum}`).border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });

                // Center align NO, NISN, and NIS columns
                worksheet.getCell(`A${rowNum}`).alignment = { horizontal: 'center', vertical: 'middle' };
                worksheet.getCell(`C${rowNum}`).alignment = { horizontal: 'center', vertical: 'middle' };
                worksheet.getCell(`D${rowNum}`).alignment = { horizontal: 'center', vertical: 'middle' };

                // Add grades for each subject
                allSubjects.forEach((subject: any, subjectIndex: number) => {
                    const col = getExcelCol(4 + subjectIndex);

                    // Use gradeMap for O(1) lookup
                    // Access using student ID and subject ID
                    const grade = gradeMap[siswa.peserta_didik_id]?.[subject.mata_pelajaran_id];

                    const gradeCell = worksheet.getCell(`${col}${rowNum}`);
                    gradeCell.value = grade !== undefined ? grade : '-';
                    gradeCell.alignment = { horizontal: 'center', vertical: 'middle' };
                    gradeCell.border = {
                        top: { style: 'thin' },
                        left: { style: 'thin' },
                        bottom: { style: 'thin' },
                        right: { style: 'thin' }
                    };
                });

                // Add Stats Data (Sum, Avg, Rank)
                const stats = studentStats[siswa.peserta_didik_id] || { sum: 0, avg: 0, rank: 0 };

                // Sum
                const sumCol = getExcelCol(statsStartIdx);
                const sumCell = worksheet.getCell(`${sumCol}${rowNum}`);
                sumCell.value = stats.sum;
                sumCell.alignment = { horizontal: 'center', vertical: 'middle' };
                sumCell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

                // Avg
                const avgCol = getExcelCol(statsStartIdx + 1);
                const avgCell = worksheet.getCell(`${avgCol}${rowNum}`);
                avgCell.value = stats.avg; // Pass raw number
                avgCell.numFmt = '0.00';   // Set Excel Number Format
                avgCell.alignment = { horizontal: 'center', vertical: 'middle' };
                avgCell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

                // Rank
                const rankCol = getExcelCol(statsStartIdx + 2);
                const rankCell = worksheet.getCell(`${rankCol}${rowNum}`);
                rankCell.value = stats.rank;
                rankCell.alignment = { horizontal: 'center', vertical: 'middle' };
                rankCell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

                // Add green fill for top 10 ranks
                if (stats.rank >= 1 && stats.rank <= 10) {
                    rankCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF90EE90' } // Light green
                    };
                }

                // Add Attendance Data
                const attData = (legerData.attendance || {})[siswa.peserta_didik_id] || { s: 0, i: 0, a: 0 };
                ['s', 'i', 'a'].forEach((key, idx) => {
                    const col = getExcelCol(attendanceStartIdx + idx);
                    const cell = worksheet.getCell(`${col}${rowNum}`);
                    cell.value = attData[key] || '-';
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
                });

                // Add Extracurricular Data
                if (ekskulList.length > 0) {
                    const ekskulStartIdx = attendanceStartIdx + 3;
                    const studentEkskul = ekskulValues[siswa.peserta_didik_id] || {};

                    ekskulList.forEach((ekskul: any, idx: number) => {
                        const col = getExcelCol(ekskulStartIdx + idx);
                        const cell = worksheet.getCell(`${col}${rowNum}`);
                        cell.value = studentEkskul[ekskul.id] || '';
                        cell.alignment = { horizontal: 'center', vertical: 'middle' };
                        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
                    });
                }
            });

            // Add Keterangan Mapel Section
            const keteranganStartRow = 8 + students.length + 2; // 2 rows gap after student data

            // Title: "Keterangan Mapel"
            worksheet.getCell(`A${keteranganStartRow}`).value = 'Keterangan Mapel:';
            worksheet.getCell(`A${keteranganStartRow}`).font = { bold: true, size: 11 };

            // List each subject with format: nm_ringkas : nm_mapel
            allSubjects.forEach((subject: any, index: number) => {
                const rowNum = keteranganStartRow + 1 + index;
                const ringkas = subject.nm_ringkas || subject.nm_mapel || 'N/A';
                const fullName = subject.nm_mapel || subject.nm_lokal || 'N/A';

                worksheet.getCell(`A${rowNum}`).value = `${ringkas} : ${fullName}`;
                worksheet.getCell(`A${rowNum}`).font = { size: 10 };
            });

            // Generate and download file
            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Leger_Nilai_${kelasInfo?.nm_kelas?.replace(/\\s+/g, '_') || 'Rapor'}.xlsx`;
            a.click();
            window.URL.revokeObjectURL(url);

            toast.success('File Excel berhasil dibuat!');
        } catch (error) {
            console.error('Error generating Excel:', error);
            toast.error('Gagal membuat file Excel: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setIsGenerating(false);
        }
    };

    const handleGenerateAllSemesterExcel = async () => {
        if (!selectedKelas) {
            toast.error('Pilih kelas terlebih dahulu');
            return;
        }

        const kelasInfo = kelasData.kelas.find(k => k.nm_kelas === selectedKelas);
        if (!kelasInfo) {
            toast.error('Data kelas tidak ditemukan');
            return;
        }

        setIsGeneratingAllSemester(true);
        setAllSemesterProgress({ current: 0, total: 0, currentSemester: '' });

        try {
            const [semesterList, sekolahData] = await Promise.all([
                fetchAllSemesters(),
                fetchSekolahData(),
            ]);

            if (semesterList.length === 0) {
                toast.error('Tidak ada data semester yang tersedia');
                return;
            }

            const orderedSemesters = [...semesterList].sort((a, b) =>
                a.semester_id.localeCompare(b.semester_id)
            );

            setAllSemesterProgress({
                current: 0,
                total: orderedSemesters.length,
                currentSemester: '',
            });

            const blocks: AllSemesterBlock[] = [];
            for (let i = 0; i < orderedSemesters.length; i++) {
                const sem = orderedSemesters[i];
                setAllSemesterProgress({
                    current: i + 1,
                    total: orderedSemesters.length,
                    currentSemester: sem.nama_semester || sem.semester_id,
                });

                const res = await fetch(
                    `/api/leger?rombongan_belajar_id=${kelasInfo.rombongan_belajar_id}&semester_id=${sem.semester_id}`
                );
                if (!res.ok) {
                    console.warn(`Skip semester ${sem.semester_id} (no data)`);
                    continue;
                }
                const data = await res.json();
                if (!data.students || data.students.length === 0) {
                    continue;
                }
                blocks.push({ semester: sem, data });
            }

            if (blocks.length === 0) {
                toast.error('Tidak ada data nilai untuk kelas ini di semester manapun');
                return;
            }

            const workbook = buildAllSemesterLegerWorkbook({
                sekolahNama: sekolahData.sekolah?.nama || '-',
                kelasNama: kelasInfo.nm_kelas,
                blocks,
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const filename = `Leger_Semua_Semester_${safeFilename(kelasInfo.nm_kelas)}.xlsx`;
            triggerExcelDownload(buffer, filename);

            toast.success(
                `File Excel berhasil dibuat (${blocks.length} semester, ${blocks.reduce((acc, b) => acc + (b.data.subjects?.length || 0), 0)} mata pelajaran)`
            );
        } catch (error) {
            console.error('Error generating all-semester leger:', error);
            toast.error('Gagal membuat leger semua semester: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setIsGeneratingAllSemester(false);
            setAllSemesterProgress({ current: 0, total: 0, currentSemester: '' });
        }
    };

    // Filter kelas based on user level
    const filteredKelas = kelasData.kelas
        .filter((kelas) => {
            const jenis = Number(kelas.jenis_rombel);
            const isRegularClass = jenis === 1 || jenis === 9;

            if (user?.level === 'Admin') return isRegularClass;
            return kelas.ptk_id === user?.ptk_id && isRegularClass;
        })
        .sort((a, b) => a.nm_kelas.localeCompare(b.nm_kelas, 'id', { numeric: true, sensitivity: 'base' }));

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Leger Rapor</h1>
                <p className="text-xs text-foreground/80">
                    Unduh leger nilai per semester atau semua semester dalam format Excel (XLSX).
                </p>
            </div>

            {activeSemester && (
                <section aria-label="Semester aktif" className="rounded-md bg-primary px-4 py-3 text-primary-foreground">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold">
                                <span className="h-2 w-2 rounded-full bg-accent-bright" aria-hidden="true" />
                                Semester aktif
                            </p>
                            <p className="text-base font-semibold">{activeSemester.nama_semester}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[11px] font-semibold">Kelas perwalian</p>
                            <p className="font-mono text-xs tabular-nums">{filteredKelas.length} rombel</p>
                        </div>
                    </div>
                </section>
            )}

            {errorKelas ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <p className="text-xs text-destructive">{errorKelas}</p>
                    <button
                        type="button"
                        onClick={fetchKelas}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            ) : isLoadingKelas ? (
                <div className="space-y-2 rounded-md border border-foreground/30 bg-card p-3" role="status">
                    <p className="text-xs text-foreground/80">Memuat data kelas...</p>
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-32 w-full" />
                </div>
            ) : filteredKelas.length === 0 ? (
                <div className="rounded-md border border-foreground/30 bg-card p-6 text-center">
                    <p className="text-xs font-medium text-foreground/80">
                        Belum ada kelas reguler yang Anda ampu pada semester aktif. Hubungi administrator sekolah untuk pendataan wali kelas.
                    </p>
                </div>
            ) : (
                <div className="grid gap-3 lg:grid-cols-12">
                    {/* Pilihan Kelas & Ekspor */}
                    <div className="h-fit overflow-hidden rounded-md border border-foreground/30 bg-card lg:col-span-5">
                        <div className="border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                            <h2 className="text-sm font-semibold">Ekspor Leger Excel</h2>
                        </div>
                        <div className="space-y-3 p-3">
                            <KelasPicker
                                id="kelas-leger"
                                kelas={filteredKelas}
                                value={selectedKelas}
                                disabled={isGenerating || isGeneratingAllSemester}
                                onChange={setSelectedKelas}
                            />

                            <Tabs defaultValue="single" className="w-full">
                                <TabsList className="grid h-8 w-full grid-cols-2 rounded-md border border-foreground/25 bg-muted p-0.5">
                                    <TabsTrigger
                                        value="single"
                                        className="h-7 rounded-sm text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                                    >
                                        Per semester
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="all-semester"
                                        className="h-7 rounded-sm text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                                    >
                                        Semua semester
                                    </TabsTrigger>
                                </TabsList>

                                <TabsContent value="single" className="mt-3 space-y-2">
                                    <Button
                                        onClick={handleGenerateExcel}
                                        disabled={!selectedKelas || isGenerating || isGeneratingAllSemester}
                                        className="w-full"
                                    >
                                        {isGenerating ? (
                                            <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Membuat file...</>
                                        ) : (
                                            <><Download className="h-4 w-4" aria-hidden="true" /> Unduh leger Excel</>
                                        )}
                                    </Button>
                                    <p className="text-[11px] text-foreground/80">
                                        Mencakup nilai seluruh siswa, rata-rata, peringkat, kehadiran, dan ekstrakurikuler.
                                    </p>
                                </TabsContent>

                                <TabsContent value="all-semester" className="mt-3 space-y-2">
                                    <div className="flex items-start gap-2 rounded-md border border-foreground/25 bg-muted/50 px-3 py-2">
                                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/80" aria-hidden="true" />
                                        <p className="text-[11px] leading-relaxed text-foreground/80">
                                            Menggabungkan nilai dari semua semester ke satu file dengan kolom SMT 1 sampai SMT 6 dan rata-rata per mata pelajaran.
                                        </p>
                                    </div>

                                    {isGeneratingAllSemester && (
                                        <div className="space-y-2 rounded-md border border-foreground/25 bg-muted/50 p-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-semibold">Mengambil data per semester</span>
                                                <span className="font-mono text-xs tabular-nums">
                                                    {allSemesterProgress.total > 0
                                                        ? Math.round((allSemesterProgress.current / allSemesterProgress.total) * 100)
                                                        : 0}%
                                                </span>
                                            </div>
                                            <Progress
                                                value={allSemesterProgress.total > 0
                                                    ? (allSemesterProgress.current / allSemesterProgress.total) * 100
                                                    : 0}
                                                className="h-2"
                                            />
                                            <p className="text-[11px] text-foreground/80">
                                                {allSemesterProgress.currentSemester || '...'} ({allSemesterProgress.current} dari {allSemesterProgress.total})
                                            </p>
                                        </div>
                                    )}

                                    <Button
                                        onClick={handleGenerateAllSemesterExcel}
                                        disabled={!selectedKelas || isGeneratingAllSemester || isGenerating}
                                        className="w-full"
                                    >
                                        {isGeneratingAllSemester ? (
                                            <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Memproses...</>
                                        ) : (
                                            <><Download className="h-4 w-4" aria-hidden="true" /> Unduh leger semua semester</>
                                        )}
                                    </Button>
                                    {!selectedKelas && (
                                        <p className="text-[11px] text-foreground/80">
                                            Pilih kelas terlebih dahulu untuk mengaktifkan tombol unduh.
                                        </p>
                                    )}
                                </TabsContent>
                            </Tabs>
                        </div>
                    </div>

                    {/* Ringkasan Pratinjau */}
                    <div className="space-y-3 lg:col-span-7">
                        {!selectedKelas ? (
                            <div className="flex min-h-[220px] items-center justify-center rounded-md border border-foreground/30 bg-card p-6 text-center">
                                <p className="text-xs font-medium text-foreground/80">
                                    Belum ada kelas yang dipilih. Pilih kelas di sebelah kiri untuk melihat ringkasan nilai.
                                </p>
                            </div>
                        ) : summary.isLoading ? (
                            <div className="space-y-3" role="status">
                                <p className="text-xs text-foreground/80">Memuat ringkasan nilai kelas...</p>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-md" />)}
                                </div>
                                <Skeleton className="h-44 w-full rounded-md" />
                            </div>
                        ) : summary.error ? (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                                <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                                <span className="text-xs text-destructive">{summary.error}</span>
                            </div>
                        ) : summary.hasData ? (
                            <>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <div className="flex items-center justify-between rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                                        <div>
                                            <p className="text-[11px] font-medium text-foreground/80">Total Siswa</p>
                                            <p className="text-lg font-semibold leading-tight tabular-nums">{summary.totalStudents}</p>
                                        </div>
                                        <Users className="h-4 w-4 text-foreground/80" aria-hidden="true" />
                                    </div>
                                    <div className="flex items-center justify-between rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                                        <div>
                                            <p className="text-[11px] font-medium text-foreground/80">Mata Pelajaran</p>
                                            <p className="text-lg font-semibold leading-tight tabular-nums">{summary.totalSubjects}</p>
                                        </div>
                                        <BookOpen className="h-4 w-4 text-foreground/80" aria-hidden="true" />
                                    </div>
                                    <div className="flex items-center justify-between rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                                        <div>
                                            <p className="text-[11px] font-medium text-foreground/80">Rata-Rata Kelas</p>
                                            <p className="text-lg font-semibold leading-tight tabular-nums text-primary">{summary.classAvg}</p>
                                        </div>
                                        <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
                                    </div>
                                </div>

                                <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                                    <div className="flex items-center justify-between border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                                        <h2 className="text-sm font-semibold">Peringkat 3 Besar</h2>
                                        <p className="text-[11px] font-medium">{selectedKelas}</p>
                                    </div>
                                    {summary.topStudents.length === 0 ? (
                                        <p className="p-4 text-center text-xs font-medium text-foreground/80">
                                            Belum ada nilai siswa di kelas ini.
                                        </p>
                                    ) : (
                                        <div className="divide-y divide-foreground/20">
                                            {summary.topStudents.map((s) => (
                                                <div key={s.rank + s.name} className="flex items-center justify-between px-3 py-2">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-muted text-xs font-semibold tabular-nums text-foreground">
                                                            {s.rank}
                                                        </span>
                                                        <div>
                                                            <p className="text-xs font-medium">{s.name}</p>
                                                            <p className="text-[11px] tabular-nums text-foreground/80">Total skor: {s.sum}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs font-semibold tabular-nums">{s.avg}</p>
                                                        <p className="text-[11px] text-foreground/80">Rata-rata</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}
        </div>
    );
}
