// The words as a file: Word, plain text, or a page for the browser's print window ("Save as PDF"). Made here, nothing is sent anywhere.
// d: { lang, kind, title, meta: [[label, value]], summary?: { overview, points, decisions }, lines?: [{ at, speaker, text }], note }
import { PAIRS, clock } from './words.js';
import { parts, site } from './site.js';

const word = (d, k) => PAIRS['pp.' + k][d.lang === 'th' ? 1 : 0], LISTS = ['points', 'decisions'], said = (d) => d.lines || [];
const nameFor = (d, ext) => `${[...String(d.title || '').normalize('NFC').replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '')].slice(0, 80).join('').trim() || word(d, 'words')} - ${d.kind}.${ext}`;

export function asFile(d, kind) {
  if (kind === 'pdf') return { name: nameFor(d, 'pdf'), type: 'text/html; charset=utf-8', body: page(d) };
  if (kind === 'txt') return { name: nameFor(d, 'txt'), type: 'text/plain; charset=utf-8', body: '\uFEFF' + text(d) };      // the mark tells older Windows programs that this is UTF-8
  return { name: nameFor(d, 'docx'), type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', body: docx(d) };
}
/** Hands the file to the browser: to be saved, or, for a PDF, to its print window. */
export async function saveFile(f) {
  if (f.type.startsWith('text/html')) return (await parts('ai')).printPage(f.body, f.name.replace(/\.pdf$/, ''));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([f.body], { type: f.type })); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

function text(d) {
  const out = [d.title, d.kind, '', ...d.meta.map(([k, v]) => `${k}: ${v}`)];
  if (d.summary) { out.push('', word(d, 'overview'), d.summary.overview); for (const k of LISTS) if (d.summary[k]?.length) out.push('', word(d, k), ...d.summary[k].map((x) => `- ${x}`)); }
  if (said(d).length) out.push('', word(d, 'words'), ...said(d).map((l) => `[${clock(l.at)}] ${l.speaker ? l.speaker + ': ' : ''}${l.text}`));
  return [...out, '', d.note, ''].join('\r\n');
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function page(d) {
  const font = (f) => new URL('fonts/' + f, site.base).href, list = (k) => (d.summary?.[k]?.length ? `<h2>${word(d, k)}</h2><ul>${d.summary[k].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  return `<!DOCTYPE html><html lang="${d.lang}"><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>
@font-face { font-family: Figtree; font-weight: 400 700; src: url("${font('figtree-latin.woff2')}") format("woff2"); unicode-range: U+0000-00FF, U+2000-206F, U+20AC; }
@font-face { font-family: "Noto Sans Thai"; font-weight: 400 700; src: url("${font('noto-sans-thai-thai.woff2')}") format("woff2"); unicode-range: U+0E01-0E5B, U+200C-200D, U+25CC; }
@page { size: A4; margin: 18mm 20mm 20mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: 400 10.5pt/1.65 Figtree, "Noto Sans Thai", sans-serif; color: #0F172A; overflow-wrap: break-word; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1 { font-size: 18pt; line-height: 1.35; font-weight: 600; } .kind, h2 { color: #155E6F; font-weight: 600; } h2 { font-size: 12.5pt; margin: 7mm 0 2mm; break-after: avoid; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 1mm 6mm; margin-top: 4mm; padding-bottom: 5mm; border-bottom: .6pt solid #B6D6DE; } dt, .at, footer { color: #475569; }
ul { padding-left: 5mm; } li { margin-bottom: 1.4mm; break-inside: avoid; } li::marker { color: #155E6F; }
.line { display: grid; grid-template-columns: 16mm 1fr; margin-bottom: 1.8mm; break-inside: avoid; } .at { font-variant-numeric: tabular-nums; } footer { margin-top: 8mm; font-size: 8.5pt; }
</style></head><body><p class="kind">${esc(d.kind)}</p><h1>${esc(d.title)}</h1><dl>${d.meta.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
${d.summary ? `<h2>${word(d, 'overview')}</h2><p>${esc(d.summary.overview)}</p>${LISTS.map(list).join('')}` : ''}
${said(d).length ? `<h2>${word(d, 'words')}</h2>${said(d).map((l) => `<div class="line"><span class="at">${clock(l.at)}</span><p>${l.speaker ? `<b>${esc(l.speaker)}</b> ` : ''}${esc(l.text)}</p></div>`).join('')}` : ''}<footer>${esc(d.note)}</footer></body></html>`;
}

// ---------------------------------------------------------------- Word: a zip of a few XML files, not compressed
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const out = [], index = [], utf8 = new TextEncoder(); let at = 0, size = 0;
  for (const [name, content] of files) {
    const n = utf8.encode(name), data = utf8.encode(content), sum = crc(data), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    for (const [v, o] of [[h, 4], [c, 6]]) { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, n.length, true); }
    h.setUint32(0, 0x04034B50, true); c.setUint32(0, 0x02014B50, true); c.setUint16(4, 20, true); c.setUint32(42, at, true);
    out.push(h, n, data); index.push(c, n); at += 30 + n.length + data.length; size += 46 + n.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054B50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...out, ...index, end]);
}
function docx(d) {
  const xml = (s) => esc(String(s ?? '').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, ' ')), HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const run = (s, p = '') => `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(s)}</w:t></w:r>`, para = (style, inner) => `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr>${inner}</w:p>`, GREY = '<w:color w:val="475569"/>', BOLD = '<w:b/><w:bCs/>';
  const body = [para('Kind', run(d.kind)), para('Title', run(d.title)), ...d.meta.map(([k, v]) => para('Meta', run(k + ': ', GREY) + run(v))),
    ...(d.summary ? [para('Heading1', run(word(d, 'overview'))), para('Normal', run(d.summary.overview)), ...LISTS.flatMap((k) => (d.summary[k]?.length ? [para('Heading1', run(word(d, k))), ...d.summary[k].map((x) => para('Bullet', run(x)))] : []))] : []),
    ...(said(d).length ? [para('Heading1', run(word(d, 'words'))), ...said(d).map((l) => para('Line', run(clock(l.at), GREY) + '<w:r><w:tab/></w:r>' + (l.speaker ? run(l.speaker + ' ', BOLD) : '') + run(l.text)))] : [])].join('');
  // Tahoma is on Windows and on the Mac, and has Thai letters. "cs" and "Cs" are Word's settings for scripts such as Thai.
  const FACE = '<w:rFonts w:ascii="Tahoma" w:hAnsi="Tahoma" w:eastAsia="Tahoma" w:cs="Tahoma"/>', sz = (n) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`, ACCENT = '<w:color w:val="155E6F"/>';
  const style = (id, name, p, r = '') => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}<w:qFormat/><w:pPr>${p}</w:pPr><w:rPr>${FACE}${r}</w:rPr></w:style>`;
  const styles = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${FACE}<w:color w:val="0F172A"/>${sz(20)}<w:lang w:val="en-GB" w:bidi="th-TH"/></w:rPr></w:rPrDefault></w:docDefaults>${style('Normal', 'Normal', '<w:spacing w:after="80" w:line="300" w:lineRule="auto"/>')}${style('Kind', 'Kind', '<w:spacing w:after="0"/>', BOLD + ACCENT)}${style('Title', 'Title', '<w:spacing w:after="120"/>', BOLD + sz(34))}${style('Meta', 'Meta', '<w:spacing w:after="20"/>')}${style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="280" w:after="80"/><w:outlineLvl w:val="0"/>', BOLD + ACCENT + sz(25))}${style('Bullet', 'List Bullet', '<w:keepLines/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>')}${style('Line', 'Transcript', '<w:keepLines/><w:tabs><w:tab w:val="left" w:pos="960"/></w:tabs><w:spacing w:after="60"/><w:ind w:left="960" w:hanging="960"/>')}${style('Footer', 'footer', '<w:spacing w:after="0"/>', GREY + sz(17))}</w:styles>`;
  const TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', rels = (all) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${all.map(([id, type, to]) => `<Relationship Id="${id}" Type="${type}" Target="${to}"/>`).join('')}</Relationships>`;
  return zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering'], ['footer1', 'footer']].map(([f, c]) => `<Override PartName="/word/${f}.xml" ContentType="${TYPE}${c}+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', rels([['rId1', REL + 'officeDocument', 'word/document.xml']])],
    ['word/_rels/document.xml.rels', rels([['rId1', REL + 'styles', 'styles.xml'], ['rId2', REL + 'numbering', 'numbering.xml'], ['rId3', REL + 'footer', 'footer1.xml']])],
    ['word/document.xml', `${HEAD}<w:document ${W}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/styles.xml', styles],
    ['word/numbering.xml', `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ['word/footer1.xml', `${HEAD}<w:ftr ${W}>${para('Footer', run(d.note))}</w:ftr>`]
  ]);
}
