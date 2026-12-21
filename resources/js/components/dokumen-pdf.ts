// Lazy load the PDF library only on explicit download.
export async function unduhPdf(judul: string, nomor: string, baris: string[]) {
    const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const clean = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, ' ');
    const header = () => {
        const p = doc.addPage([595, 842]);
        p.drawText('AR COMPUTER', { x: 42, y: 790, size: 14, font: bold, color: rgb(.08,.25,.68) });
        p.drawText(clean(judul), { x: 42, y: 750, size: 20, font: bold });
        p.drawText(clean(nomor), { x: 42, y: 725, size: 11, font });
        p.drawLine({ start: { x:42,y:710 }, end:{ x:550,y:710 }, thickness:1 });
        p.drawText('Halaman ' + doc.getPageCount(), { x: 42, y: 32, size: 9, font });

        return p;
    };
    let page = header();
    let y = 680;

    for (const row of baris) {
        for (const part of String(row ?? '-').split('\n')) {
            let line = '';

            for (const word of clean(part).split(/\s+/).flatMap(w => w.match(/.{1,40}/g) ?? [''])) {
                if (font.widthOfTextAtSize(line + ' ' + word, 11) > 500) {
                    page.drawText(line, { x: 42, y, size: 11, font });
                    y -= 17;
                    line = '';
                }

                if (y < 65) {
                    page = header(); y = 680;
                }

                line = (line + ' ' + word).trim();
            }

            if (y < 65) {
                page = header(); y = 680;
            }

            page.drawText(line, { x: 42, y, size: 11, font });
            y -= 24;
        }
    }

    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([new Uint8Array(await doc.save())], {type:'application/pdf'}));
    link.download = judul + '-' + nomor + '.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
