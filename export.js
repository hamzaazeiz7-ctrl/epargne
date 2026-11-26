'use strict';
/* SGC Épargne Pilotée — exports Excel (.xlsx), Word (.docx), PDF (impression), CSV — sans bibliothèque externe */

/* ---------- ZIP (sans compression) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipBuild(files) {
  const chunks = [], cd = []; let off = 0; const d = new Date();
  const dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  for (const f of files) {
    const name = te.encode(f.name), data = typeof f.data === 'string' ? te.encode(f.data) : f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    chunks.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    cd.push(new Uint8Array(ch.buffer), name); off += 30 + name.length + data.length;
  }
  const cdSize = cd.reduce((s, c) => s + c.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob([...chunks, ...cd, new Uint8Array(end.buffer)]);
}
const xe = v => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- valeurs d'affichage ---------- */
function cellText(v, t) {
  if (v === null || v === undefined || v === '') return '—';
  if (t === 'money') return fmt(v, { force: true, nocur: true }); if (t === 'pct') return pct(v); if (t === 'date') return fmtDate(v); if (t === 'int') return String(v); return String(v);
}
const colLetter = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const serial = iso => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5) + 25569;

/* ---------- XLSX ---------- */
function xlsxStyles() {
  const d = db.settings.decimals, mf = d === 3 ? '#,##0.000' : d === 2 ? '#,##0.00' : '#,##0';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="${mf}"/><numFmt numFmtId="165" formatCode="0.0&quot; %&quot;"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="5"><font><sz val="11"/><color rgb="FF000000"/><name val="Book Antiqua"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Book Antiqua"/></font><font><b/><sz val="18"/><color rgb="FF14306B"/><name val="Book Antiqua"/></font><font><b/><sz val="11"/><color rgb="FF000000"/><name val="Book Antiqua"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Book Antiqua"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B3990"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFCFD5E6"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF14306B"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="12"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment horizontal="center"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="3" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}
function xcell(ref, v, t, style) {
  if (v === null || v === undefined || v === '') return `<c r="${ref}" s="${style ?? 0}"/>`;
  if (t === 'date' && isDate(v)) return `<c r="${ref}" s="4"><v>${serial(v)}</v></c>`;
  if (t === 'money' || t === 'int' || t === 'pct') return `<c r="${ref}" s="${style ?? ({ money: 2, int: 3, pct: 5 }[t])}"><v>${Number(v)}</v></c>`;
  return `<c r="${ref}" s="${style ?? 0}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
}
function xsheet(sec) {
  const cols = sec.cols, n = cols.length;
  let rows = `<row r="1" ht="30" customHeight="1">${cols.map((c, i) => `<c r="${colLetter(i)}1" s="1" t="inlineStr"><is><t>${xe(c.h)}</t></is></c>`).join('')}</row>`;
  sec.rows.forEach((r, ri) => { rows += `<row r="${ri + 2}">${cols.map((c, i) => xcell(colLetter(i) + (ri + 2), r[c.k], c.t, c.t === 'text' && c.wrap ? 11 : undefined)).join('')}</row>`; });
  let last = sec.rows.length + 1;
  (sec.foot || []).forEach((f, fi) => { const rr = last + 1 + fi; rows += `<row r="${rr}">${cols.map((c, i) => { const v = f.cells[c.k]; return c.t === 'money' && v != null ? `<c r="${colLetter(i)}${rr}" s="8"><v>${v}</v></c>` : `<c r="${colLetter(i)}${rr}" s="9"${i === 0 ? ` t="inlineStr"><is><t>${xe(f.label)}</t></is></c>` : '/>'}`; }).join('')}</row>`; });
  const widths = cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w || 16}" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${widths}</cols><sheetData>${rows}</sheetData>${sec.rows.length ? `<autoFilter ref="A1:${colLetter(n - 1)}${sec.rows.length + 1}"/>` : ''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape"/></worksheet>`;
}
function xsommaire(doc, names) {
  let r = 1, rows = '', links = '';
  const put = (cells, ht) => { rows += `<row r="${r}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>${cells}</row>`; r++; };
  put(`<c r="A1" s="6" t="inlineStr"><is><t>${xe(doc.title)}</t></is></c>`, 28); put(`<c r="A2" s="0" t="inlineStr"><is><t>${xe(doc.subtitle)}</t></is></c>`);
  put(''); put(`<c r="A4" s="7" t="inlineStr"><is><t>Chiffres clés</t></is></c>`);
  doc.kpis.forEach(([l, v]) => { put(`<c r="A${r}" s="0" t="inlineStr"><is><t>${xe(l)}</t></is></c><c r="B${r}" s="0" t="inlineStr"><is><t>${xe(v)}</t></is></c>`); });
  put(''); put(`<c r="A${r}" s="7" t="inlineStr"><is><t>Sommaire des feuilles</t></is></c>`);
  names.forEach((n, i) => { links += `<hyperlink ref="A${r}" location="'${n.replace(/'/g, "''")}'!A1" display="${xe(n)}"/>`; put(`<c r="A${r}" s="10" t="inlineStr"><is><t>${i + 1}. ${xe(n)}</t></is></c>`); });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><cols><col min="1" max="1" width="46" customWidth="1"/><col min="2" max="2" width="30" customWidth="1"/></cols><sheetData>${rows}</sheetData><hyperlinks>${links}</hyperlinks><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>`;
}
function xlsxBuild(doc) {
  const names = [], used = new Set();
  doc.sections.forEach(s => { let n = (s.sheet || s.title).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31) || 'Feuille', k = 2; while (used.has(n.toLowerCase())) n = n.slice(0, 28) + ' ' + k++; used.add(n.toLowerCase()); names.push(n); });
  const all = ['Sommaire', ...names], files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${all.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${all.map((n, i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${all.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${all.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: xlsxStyles() }, { name: 'xl/worksheets/sheet1.xml', data: xsommaire(doc, names) }
  ];
  doc.sections.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 2}.xml`, data: xsheet(s) }));
  return zipBuild(files);
}

/* ---------- PNG à partir d'un SVG ---------- */
function svgToPng(svg, w, h, scale = 2, bg = '#fff') {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale); const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? b.arrayBuffer().then(a => res(new Uint8Array(a))) : rej(new Error('Image impossible')), 'image/png'); };
    img.onerror = () => rej(new Error('Graphique illisible')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
const svgSize = s => { const m = s.match(/width="(\d+)" height="(\d+)"/); return m ? [+m[1], +m[2]] : [720, 320]; };
async function logoPng() { try { const t = await (await fetch('logos/sgc-horizontal-couleur.svg')).text(), m = t.match(/viewBox="0 0 (\d+) (\d+)"/), w = m ? +m[1] : 720, h = m ? +m[2] : 160; return { png: await svgToPng(t, w, h, 1.5, null), w, h }; } catch { return null; } }

/* ---------- DOCX ---------- */
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const wrun = (t, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}${o.u ? '<w:u w:val="single"/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ''}</w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
const wp = (inner, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}${o.pb ? '<w:pageBreakBefore/>' : ''}${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}</w:pPr>${inner}</w:p>`;
function wimg(rid, id, w, h, name) { const cx = Math.round(w * 9525), cy = Math.round(h * 9525); return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${xe(name)}" descr="${xe(name)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${xe(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`; }
function wtable(sec, total) {
  const cols = sec.cols, sum = cols.reduce((s, c) => s + (c.w || 16), 0), ws = cols.map(c => Math.floor(total * (c.w || 16) / sum));
  const cell = (txt, i, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${ws[i]}" w:type="dxa"/>${o.head ? '<w:shd w:val="clear" w:color="auto" w:fill="2B3990"/>' : ''}${o.foot ? '<w:shd w:val="clear" w:color="auto" w:fill="E4EBFA"/>' : ''}</w:tcPr><w:p><w:pPr><w:pStyle w:val="TableText"/><w:jc w:val="${o.head ? 'center' : (cols[i].t === 'money' || cols[i].t === 'pct' || cols[i].t === 'int') ? 'right' : 'left'}"/></w:pPr>${wrun(txt, o.head ? { b: 1, color: 'FFFFFF', sz: 17 } : o.foot ? { b: 1, sz: 17 } : { sz: 17 })}</w:p></w:tc>`;
  let x = `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="CFD5E6"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
  x += `<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${cols.map((c, i) => cell(c.h, i, { head: 1 })).join('')}</w:tr>`;
  sec.rows.forEach(r => { x += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cols.map((c, i) => cell(cellText(r[c.k], c.t), i)).join('')}</w:tr>`; });
  (sec.foot || []).forEach(f => { x += `<w:tr>${cols.map((c, i) => cell(i === 0 ? f.label : (f.cells[c.k] != null ? cellText(f.cells[c.k], c.t) : ''), i, { foot: 1 })).join('')}</w:tr>`; });
  return x + '</w:tbl>' + wp('', {});
}
async function docxBuild(doc) {
  const land = doc.sections.some(s => s.cols.length > 6), PW = land ? 14570 : 9638, files = [], rels = [];
  let rid = 10, did = 1; const imgs = [];
  const addImg = (png, name) => { const id = 'rId' + rid++; files.push({ name: `word/media/img${imgs.length + 1}.png`, data: png }); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img${imgs.length + 1}.png"/>`); imgs.push(name); return id; };
  let body = '';
  if (db.settings.logo) { const lg = await logoPng(); if (lg) { const r = addImg(lg.png, 'Logo SGC'); body += wp(wimg(r, did++, 190, 190 * lg.h / lg.w, 'Logo SGC'), { jc: 'left' }); } }
  body += wp(wrun(doc.title), { style: 'Title' }) + wp(wrun(doc.subtitle), { style: 'Subtitle' }) + wp(wrun('Généré le ' + fmtDate(localDay()) + ' à ' + new Date().toTimeString().slice(0, 5)), { style: 'Subtitle' });
  const heads = [...(doc.kpis.length ? ['Chiffres clés'] : []), ...(doc.charts.length ? ['Graphiques'] : []), ...doc.sections.map(s => s.title)];
  body += wp(wrun('Sommaire'), { style: 'Heading1' }) + heads.map((h, i) => wp(`<w:hyperlink w:anchor="sec${i}"><w:r><w:rPr><w:color w:val="24489A"/><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">${i + 1}. ${xe(h)}</w:t></w:r></w:hyperlink>`, { jc: 'left' })).join('');
  let si = 0; const H = (t, o = {}) => { const i = si++; return `<w:p><w:pPr><w:pStyle w:val="Heading1"/>${o.pb ? '<w:pageBreakBefore/>' : ''}</w:pPr><w:bookmarkStart w:id="${i + 1}" w:name="sec${i}"/>${wrun(`${i + 1}. ${t}`)}<w:bookmarkEnd w:id="${i + 1}"/></w:p>`; };
  if (doc.kpis.length) { body += H('Chiffres clés', { pb: 1 }) + wtable({ cols: [{ h: 'Indicateur', k: 'l', t: 'text', w: 40 }, { h: 'Valeur', k: 'v', t: 'text', w: 30 }], rows: doc.kpis.map(([l, v]) => ({ l, v })) }, Math.min(PW, 8000)); }
  if (doc.charts.length) { body += H('Graphiques', { pb: !doc.kpis.length }); for (const c of doc.charts) { const [w, h] = svgSize(c.svg), png = await svgToPng(c.svg, w, h, 2), r = addImg(png, c.title), dw = Math.min(land ? 640 : 600, w); body += wp(wrun(c.title, { b: 1, color: '24489A' }), { style: 'Heading3', keep: 1 }) + wp(wimg(r, did++, dw, dw * h / w, c.title), { jc: 'center' }); } }
  doc.sections.forEach(s => { body += H(s.title, { pb: s.role === 'detail' || si === 0 }); if (s.text) body += wp(wrun(s.text)); body += s.rows.length ? wtable(s, PW) : wp(wrun('Aucune donnée.')); });
  body += `<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="${land ? 16838 : 11906}" w:h="${land ? 11906 : 16838}"${land ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>`;
  const sty = (id, name, ppr, rpr, extra = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/>${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const font = '<w:rFonts w:ascii="Book Antiqua" w:hAnsi="Book Antiqua" w:cs="Book Antiqua" w:eastAsia="Book Antiqua"/>';
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W_NS}><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:color w:val="000000"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${sty('Title', 'Title', '<w:spacing w:before="240" w:after="60" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', '<w:b/><w:color w:val="14306B"/><w:sz w:val="48"/>')}${sty('Subtitle', 'Subtitle', '<w:spacing w:after="40" w:line="276" w:lineRule="auto"/><w:jc w:val="left"/>', '<w:color w:val="2899D5"/><w:sz w:val="24"/>')}
${sty('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="360" w:after="120" w:line="276" w:lineRule="auto"/><w:jc w:val="left"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="14306B"/><w:sz w:val="32"/>')}${sty('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:jc w:val="left"/><w:outlineLvl w:val="1"/>', '<w:b/><w:color w:val="24489A"/><w:sz w:val="26"/>')}${sty('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="160" w:after="60"/><w:jc w:val="left"/><w:outlineLvl w:val="2"/>', '<w:b/><w:color w:val="2899D5"/><w:sz w:val="24"/>')}
${sty('TableText', 'Table Text', '<w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', '<w:sz w:val="17"/>')}${sty('Footer', 'footer', '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', '<w:color w:val="000000"/><w:sz w:val="18"/>')}</w:styles>`;
  const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W_NS}><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr>${wrun(APP_NAME + ' — page ', { sz: 18 })}<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  files.push({ name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: 'word/_rels/document.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${rels.join('')}</Relationships>` },
    { name: 'word/document.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W_NS}><w:body>${body}</w:body></w:document>` }, { name: 'word/styles.xml', data: styles }, { name: 'word/footer1.xml', data: footer });
  return zipBuild(files);
}

/* ---------- CSV / PDF ---------- */
function csvBuild(doc, secIdx) {
  const s = doc.sections.find(x => x.role === 'detail') || doc.sections[secIdx || 0], q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const val = (v, t) => v == null ? '' : t === 'money' || t === 'pct' ? String(v).replace('.', ',') : t === 'date' ? fmtDate(v) : v;
  return '﻿' + [s.cols.map(c => q(c.h)).join(';'), ...s.rows.map(r => s.cols.map(c => q(val(r[c.k], c.t))).join(';'))].join('\r\n');
}
function printHtml(doc) {
  const cell = (r, c) => `<td class="${['money', 'pct', 'int'].includes(c.t) ? 'r' : ''}">${esc(cellText(r[c.k], c.t))}</td>`;
  const tbl = s => `<table><thead><tr>${s.cols.map(c => `<th class="${['money', 'pct', 'int'].includes(c.t) ? 'r' : ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r => `<tr>${s.cols.map(c => cell(r, c)).join('')}</tr>`).join('')}${(s.foot || []).map(f => `<tr style="font-weight:bold;background:#e4ebfa">${s.cols.map((c, i) => `<td class="${c.t === 'money' ? 'r' : ''}">${i === 0 ? esc(f.label) : (f.cells[c.k] != null ? esc(cellText(f.cells[c.k], c.t)) : '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const heads = [...(doc.kpis.length ? ['Chiffres clés'] : []), ...(doc.charts.length ? ['Graphiques'] : []), ...doc.sections.map(s => s.title)];
  return `${db.settings.logo ? `<div class="logo"><img src="logos/sgc-horizontal-couleur.svg" alt="Logo SGC"></div>` : ''}<h1>${esc(doc.title)}</h1><p>${esc(doc.subtitle)}<br>Généré le ${fmtDate(localDay())}</p><h2>Sommaire</h2><ol class="som">${heads.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
  ${doc.kpis.length ? `<h2 class="pb">Chiffres clés</h2><div class="kp">${doc.kpis.map(([l, v]) => `<div>${esc(l)}<b>${esc(v)}</b></div>`).join('')}</div>` : ''}${doc.charts.length ? `<h2>Graphiques</h2>${doc.charts.map(c => `<h3>${esc(c.title)}</h3>${c.svg}`).join('')}` : ''}
  ${doc.sections.map(s => `<h2 ${s.role === 'detail' ? 'class="pb"' : ''}>${esc(s.title)}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}${s.rows.length ? tbl(s) : '<p>Aucune donnée.</p>'}`).join('')}`;
}
function printDoc(doc) {
  const root = $('#printroot'); root.innerHTML = printHtml(doc); document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); root.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); setTimeout(() => window.print(), 200); setTimeout(() => { if (document.body.classList.contains('printing')) done(); }, 120000);
}

/* ---------- documents ---------- */
function buildReport(f = UI.filter) {
  const A = analysis(f), oid = f.obj, on = oid ? objById(oid)?.name : '', per = (f.from || f.to) ? `Période : ${f.from ? monthLabel(f.from) : 'début'} → ${f.to ? monthLabel(f.to) : 'fin'}` : 'Toutes les périodes';
  const sub = `${per}${on ? ' · Objectif : ' + on : ''} · Montants en ${db.settings.currency}`;
  const rows1 = A.ms.map((m, i) => { const t = monthTotals(m); return { month: monthLabel(m.month), income: m.income, expenses: m.expenses, available: m.available, planned: A.planV[i], real: A.realV[i], remaining: oid ? null : t.remaining, rate: m.income > 0 && !oid ? t.total / m.income * 100 : null, status: monthStatus(m).label, alerts: (oid ? issues(evaluateMonth(m)).filter(a => a.objId === oid) : issues(evaluateMonth(m))).length }; });
  const sum = k => r3(rows1.reduce((s, r) => s + (r[k] || 0), 0));
  const objs = objectives().filter(o => !o.archived && (!oid || o.id === oid)).map(o => { const s = objStats(o); return { name: o.name, prio: o.priority, target: s.tgt, bal: s.bal, rem: s.rem, pct: s.pct, min: o.minimum, req: s.req, date: o.date, status: s.status.label }; });
  const detail = []; A.ms.forEach(m => objectives().filter(o => !oid || o.id === oid).forEach(o => { const p = planned(m, o.id), a = m.actual && typeof m.actual[o.id] === 'number' ? m.actual[o.id] : null; if (p > 0 || a != null) detail.push({ month: monthLabel(m.month), obj: o.name, planned: p, real: a, gap: a != null ? r3(a - p) : null }); }));
  const alerts = []; A.ms.forEach(m => evaluateMonth(m).filter(a => !oid || a.objId === oid).forEach(a => alerts.push({ month: monthLabel(m.month), sev: SEVERITIES[a.sev], msg: a.msg })));
  const checks = runChecks().map(c => ({ t: c.t, r: c.s === 'ok' ? 'Conforme' : 'À examiner', d: c.items.slice(0, 3).join(' ; ') || '—' }));
  const C = chartSet(A, PAL_EXP, true);
  const T = (h, k, t, w) => ({ h, k, t, w });
  return {
    title: APP_NAME + ' — Rapport d’épargne', subtitle: sub, filename: 'SGC_Epargne_Rapport_' + localDay(),
    kpis: [['Épargne cumulée (tous objectifs)', fmt(totalSaved(), { force: true })], ['Disponible sur la période', fmt(A.available, { force: true })], ['Affecté sur la période', fmt(A.allocated, { force: true })], ['Taux d’affectation', A.available ? pct(A.allocated / A.available * 100) : '—'], ['Taux d’épargne moyen', A.rate == null ? '—' : pct(A.rate)], ['Non affecté', fmt(A.unalloc, { force: true })], ['Mois conformes', A.ms.length ? pct(A.compliant / A.ms.length * 100, 0) : '—'], ['Écart plan / réel cumulé', A.withReal.length ? fmt(A.gap, { force: true }) : '—']],
    charts: A.ms.length ? [{ title: 'Évolution mensuelle', svg: C.monthly }, { title: 'Épargne cumulée', svg: C.cumul }, { title: 'Répartition par objectif', svg: C.dist }, { title: 'Objectifs : cible et solde', svg: C.targets }].filter(c => c.svg.startsWith('<svg')) : [],
    sections: [
      { title: 'Synthèse mensuelle', sheet: 'Synthèse mensuelle', role: 'synth', cols: [T('Mois', 'month', 'text', 16), T('Revenu', 'income', 'money', 14), T('Charges', 'expenses', 'money', 14), T('Disponible', 'available', 'money', 15), T('Prévu', 'planned', 'money', 15), T('Réalisé', 'real', 'money', 15), T('Reste', 'remaining', 'money', 14), T('Taux d’épargne', 'rate', 'pct', 12), T('Statut', 'status', 'text', 14), T('Alertes', 'alerts', 'int', 9)], rows: rows1, foot: rows1.length ? [{ label: 'Total', cells: { income: sum('income'), expenses: sum('expenses'), available: sum('available'), planned: sum('planned'), real: sum('real'), remaining: oid ? null : sum('remaining') } }] : [] },
      { title: 'Situation des objectifs', sheet: 'Objectifs', role: 'synth', cols: [T('Objectif', 'name', 'text', 22), T('Priorité', 'prio', 'int', 9), T('Cible', 'target', 'money', 15), T('Solde', 'bal', 'money', 15), T('Reste', 'rem', 'money', 15), T('Avancement', 'pct', 'pct', 12), T('Minimum', 'min', 'money', 13), T('Versement requis', 'req', 'money', 15), T('Date cible', 'date', 'date', 13), T('Statut', 'status', 'text', 15)], rows: objs, foot: objs.length ? [{ label: 'Total', cells: { target: r3(objs.reduce((s, o) => s + o.target, 0)), bal: r3(objs.reduce((s, o) => s + o.bal, 0)), rem: r3(objs.reduce((s, o) => s + o.rem, 0)) } }] : [] },
      { title: 'Détail par mois et par objectif', sheet: 'Détail', role: 'detail', cols: [T('Mois', 'month', 'text', 18), T('Objectif', 'obj', 'text', 24), T('Prévu', 'planned', 'money', 15), T('Réalisé', 'real', 'money', 15), T('Écart', 'gap', 'money', 14)], rows: detail },
      { title: 'Alertes et anomalies', sheet: 'Alertes', role: 'detail', cols: [T('Mois', 'month', 'text', 18), T('Niveau', 'sev', 'text', 14), T('Message', 'msg', 'text', 80)], rows: alerts },
      { title: 'Contrôle de cohérence', sheet: 'Cohérence', role: 'synth', cols: [T('Contrôle', 't', 'text', 36), T('Résultat', 'r', 'text', 14), T('Détail', 'd', 'text', 70)], rows: checks }
    ]
  };
}
function buildJournal() {
  const R = journalRows(), T = (h, k, t, w) => ({ h, k, t, w });
  return { title: APP_NAME + ' — Journal d’audit', subtitle: R.length + ' entrée(s)', filename: 'SGC_Epargne_Journal_' + localDay(), kpis: [], charts: [], sections: [{ title: 'Journal', role: 'detail', cols: [T('Date', 'd', 'text', 18), T('Action', 'a', 'text', 16), T('Module', 'm', 'text', 14), T('Détail', 'txt', 'text', 90)], rows: R.map(l => ({ d: fmtDT(l.t), a: ACTIONS[l.a] || l.a, m: l.m, txt: l.txt })) }] };
}
const DOCS = { report: () => buildReport(), journal: () => buildJournal() };
async function runExport(key, kind) {
  try {
    const doc = DOCS[key](); let blob, ext;
    if (kind === 'pdf') { printDoc(doc); logAct(`Export PDF — ${doc.title}`, 'export', 'export', true); commit(); return; }
    if (kind === 'xlsx') { blob = xlsxBuild(doc); ext = 'xlsx'; } else if (kind === 'docx') { blob = await docxBuild(doc); ext = 'docx'; } else { blob = new Blob([csvBuild(doc)], { type: 'text/csv;charset=utf-8' }); ext = 'csv'; }
    downloadBlob(blob, '', `${doc.filename}.${ext}`); logAct(`Export ${ext.toUpperCase()} — ${doc.title}`, 'export', 'export', true); commit(); toast('Fichier généré : ' + doc.filename + '.' + ext);
  } catch (e) { toast('Export impossible : ' + e.message, true); }
}
