<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>
    <w:p><w:r><w:rPr><w:b/><w:color w:val="1D4ED8"/></w:rPr><w:t>AR COMPUTER</w:t></w:r></w:p>
    <w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Surat Jalan Transfer Antar Cabang</w:t></w:r></w:p>
    <w:p><w:pPr><w:spacing w:after="360"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>{{ $nomor }}</w:t></w:r></w:p>
    @php
        $tables = [
            [[2800, 6800], [
                ['Nomor transfer', $kirim->nomor_transfer],
                ['Tanggal pengiriman', $kirim->tanggal_kirim ? \Carbon\Carbon::parse($kirim->tanggal_kirim)->format('d/m/Y') : 'Tidak tercatat'],
                ['Cabang asal', $kirim->asal], ['Cabang tujuan', $kirim->tujuan],
                ['Kurir', $kirim->kurir ?: 'Tidak tercatat'],
            ]],
            [[800, 5000, 2200, 1600], [
                ['No.', 'Nama barang', 'Jumlah dikirim', 'Satuan'],
                ['1', $kirim->barang, $kirim->jumlah, $kirim->satuan],
            ]],
            [[4800, 4800], [['Pengirim', 'Penerima'], ['______________________', '______________________']]],
        ];
    @endphp
    @foreach($tables as $index => [$widths, $rows])
        <w:tbl>
            <w:tblPr><w:tblW w:w="9600" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr>
            <w:tblGrid>
                @foreach($widths as $width)
                    <w:gridCol w:w="{{ $width }}"/>
                @endforeach
            </w:tblGrid>
            @foreach($rows as $i => $row)
                <w:tr>
                    @foreach($row as $j => $value)
                        <w:tc>
                            <w:tcPr>
                                <w:tcW w:w="{{ $widths[$j] }}" w:type="dxa"/>
                                <w:shd w:fill="{{ $index === 1 ? ($i === 0 ? '1E3A5F' : 'EFF6FF') : 'FFFFFF' }}"/>
                            </w:tcPr>
                            <w:p>
                                <w:pPr>
                                    <w:spacing w:before="{{ $index === 2 && $i === 1 ? 1300 : 100 }}" w:after="100"/>
                                    <w:ind w:left="100" w:right="100"/>
                                    <w:jc w:val="{{ $index === 2 || ($index === 1 && $j !== 1) ? 'center' : 'left' }}"/>
                                </w:pPr>
                                <w:r>
                                    <w:rPr>
                                        @if($index === 0 ? $j === 0 : $i === 0)
                                            <w:b/>
                                        @endif
                                        <w:color w:val="{{ $index === 1 && $i === 0 ? 'FFFFFF' : '172B45' }}"/>
                                    </w:rPr>
                                    <w:t>{{ $value }}</w:t>
                                </w:r>
                            </w:p>
                        </w:tc>
                    @endforeach
                </w:tr>
            @endforeach
        </w:tbl>
        <w:p><w:pPr><w:spacing w:after="200"/></w:pPr></w:p>
    @endforeach
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1153" w:bottom="1200" w:left="1153" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr>
</w:body>
</w:document>
