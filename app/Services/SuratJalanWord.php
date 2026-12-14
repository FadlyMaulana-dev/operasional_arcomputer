<?php

namespace App\Services;

use Illuminate\Support\Str;
use Phar;
use PharData;

class SuratJalanWord
{
    public function buat(string $nomor, object $kirim): string
    {
        $path = sys_get_temp_dir().DIRECTORY_SEPARATOR.Str::uuid().'.zip';
        try {
            $zip = new PharData($path, 0, null, Phar::ZIP);
            $zip['[Content_Types].xml'] = <<<'XML'
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>
XML;
            $zip['_rels/.rels'] = <<<'XML'
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
XML;
            $zip['word/_rels/document.xml.rels'] = <<<'XML'
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>
XML;
            $zip['word/styles.xml'] = <<<'XML'
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="000000"/><w:sz w:val="40"/></w:rPr></w:style>
</w:styles>
XML;
            $xml = view('surat-jalan.transfer', compact('nomor', 'kirim'))->render();
            $zip['word/document.xml'] = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $xml);
            unset($zip);

            return file_get_contents($path);
        } finally {
            if (is_file($path)) {
                Phar::unlinkArchive($path);
            }
        }
    }
}
