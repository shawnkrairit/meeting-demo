// The summary as a file: PDF (printed by a Chrome or Edge on this computer, which shapes Thai correctly), Word and plain text.
import { Buffer } from '../../local/node/buffer.js';
import { crc32, deflateRawSync } from '../../local/node/zlib.js';

const LABEL = {
  en: { file: 'Summary', kind: 'Meeting summary', date: 'Date', length: 'Length', people: 'Speakers', overview: 'Overview', points: 'Key points', decisions: 'Decisions', next: 'Next steps', transcript: 'Transcript', h: 'h', min: 'min', note: 'Written by AI. Check before use.', long: 'Written by AI from a long meeting. Check dates and amounts before use.', untitled: 'Meeting' },
  th: { file: 'สรุปการประชุม', kind: 'สรุปการประชุม', date: 'วันที่', length: 'ระยะเวลา', people: 'ผู้พูด', overview: 'ภาพรวม', points: 'ประเด็นสำคัญ', decisions: 'ข้อสรุป', next: 'ขั้นตอนถัดไป', transcript: 'บันทึกคำพูด', h: 'ชม.', min: 'นาที', note: 'สรุปโดย AI โปรดตรวจสอบก่อนใช้งาน', long: 'สรุปโดย AI จากการประชุมที่ยาว โปรดตรวจสอบวันที่และตัวเลขก่อนใช้งาน', untitled: 'การประชุม' },
};
const LISTS = ['points', 'decisions'];

export const clock = (s) => { s = Math.max(0, Math.floor(s)); const p = (n) => String(n).padStart(2, '0'); return `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
/** The lines under the title: [label, value]. */
function meta(d) {
  const t = LABEL[d.lang], out = [], min = Math.round((d.seconds || 0) / 60);
  if (d.startedAt) out.push([t.date, new Intl.DateTimeFormat(d.lang === 'th' ? 'th-TH' : 'en-GB', { timeZone: d.timeZone, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d.startedAt))]);
  if (d.seconds) out.push([t.length, min < 1 ? `1 ${t.min}` : `${min >= 60 ? `${Math.floor(min / 60)} ${t.h} ` : ''}${min % 60 || min < 60 ? `${min % 60} ${t.min}` : ''}`.trim()]);
  if (d.people.length) out.push([t.people, d.people.join(', ')]);
  return out;
}

/** A file name that every system accepts. */
export function fileName(title, lang, ext) {
  const clean = String(title || '').normalize('NFC').replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '');
  return `${[...clean].slice(0, 80).join('').trim() || LABEL[lang].untitled} - ${LABEL[lang].file}.${ext}`;
}

// ---------------------------------------------------------------- text
const noteOf = (d) => LABEL[d.lang][d.long ? 'long' : 'note'];
export function exportText(d) {
  const t = LABEL[d.lang], out = [d.title || t.untitled, t.kind, '', ...meta(d).map(([k, v]) => `${k}: ${v}`), '', t.overview, d.summary.overview];
  for (const k of LISTS) if (d.summary[k].length) out.push('', t[k], ...d.summary[k].map((x) => `- ${x}`));
  if (d.transcript?.length) out.push('', t.transcript, ...d.transcript.map((l) => `[${clock(l.at)}] ${l.speaker ? l.speaker + ': ' : ''}${l.text}`));
  out.push('', noteOf(d), '');
  return Buffer.from('\uFEFF' + out.join('\r\n'), 'utf8');                // the mark tells older Windows programs that this is UTF-8
}

// ---------------------------------------------------------------- PDF
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const FONTS = [['Figtree', 'figtree-latin-ext.woff2', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['Figtree', 'figtree-latin.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['Noto Sans Thai', 'noto-sans-thai-thai.woff2', 'U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC']];
const fontFaces = () => '';

export function toHtml(d, faces = fontFaces()) {
  const t = LABEL[d.lang], css = JSON.stringify(noteOf(d)), title = d.title || t.untitled;
  const rows = (d.transcript || []).map((l) => `<div class="line"><span class="at">${clock(l.at)}</span><p>${l.speaker ? `<b>${esc(l.speaker)}</b> ` : ''}${esc(l.text)}</p></div>`).join('\n');
  return `<!DOCTYPE html>
<html lang="${d.lang}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:"><title>${esc(title)}</title>
<style>
${faces}
@page { size: A4; margin: 18mm 20mm 22mm; font: 8.5pt Figtree, 'Noto Sans Thai', sans-serif; color: #4B5563;
  @bottom-left { content: ${css}; } @bottom-right { content: counter(page) " / " counter(pages); } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: 400 10.5pt/1.65 Figtree, 'Noto Sans Thai', sans-serif; color: #0F172A; -webkit-print-color-adjust: exact; print-color-adjust: exact; overflow-wrap: break-word; }
header { display: flex; align-items: center; gap: 5mm; padding-bottom: 5mm; border-bottom: .6pt solid #C9DDE2; }
header img { width: 12mm; height: 12mm; object-fit: contain; flex: none; }
h1 { font-size: 18pt; line-height: 1.35; font-weight: 600; text-wrap: balance; }
.kind { color: #155E6F; font-weight: 600; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 1mm 6mm; margin-top: 5mm; }
dt { color: #4B5563; }
h2 { font-size: 12.5pt; font-weight: 600; color: #155E6F; margin: 7mm 0 2mm; break-after: avoid; }
ul { padding-left: 5mm; } li { margin-bottom: 1.4mm; break-inside: avoid; } li::marker { color: #155E6F; }
.line { display: grid; grid-template-columns: 16mm 1fr; margin-bottom: 1.8mm; break-inside: avoid; font-size: 9.5pt; }
.at { color: #4B5563; font-variant-numeric: tabular-nums; }
.talk { break-before: page; } .talk h2 { margin-top: 0; }
</style></head><body>
<header>${d.logo ? `<img alt="" src="data:image/png;base64,${d.logo.toString('base64')}">` : ''}<div><p class="kind">${t.kind}</p><h1>${esc(title)}</h1></div></header>
<dl>${meta(d).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
<h2>${t.overview}</h2><p>${esc(d.summary.overview)}</p>
${LISTS.map((k) => (d.summary[k].length ? `<h2>${t[k]}</h2><ul>${d.summary[k].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')).join('\n')}
${rows ? `<section class="talk"><h2>${t.transcript}</h2>${rows}</section>` : ''}
</body></html>`;
}

export const exportPdf = async () => { throw Object.assign(new Error('Printed by the page.'), { code: 'no-browser' }); };

// ---------------------------------------------------------------- Word (.docx)
/** Files into one zip. */
function zip(files) {
  const parts = [], index = [];
  let at = 0;
  for (const [name, content] of files) {
    const n = Buffer.from(name), raw = Buffer.from(content), data = deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc32(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, data); index.push(c, n);
    at += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}
export function exportWord(d) {
  const t = LABEL[d.lang], xml = (s) => esc(String(s ?? '').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, ' ')), title = d.title || t.untitled;
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const run = (s, p = '') => `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(s)}</w:t></w:r>`, para = (style, inner) => `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr>${inner}</w:p>`;
  const BOLD = '<w:b/><w:bCs/>', GREY = '<w:color w:val="4B5563"/>', field = (f) => `<w:fldSimple w:instr=" ${f} "><w:r><w:t>1</w:t></w:r></w:fldSimple>`;
  const SIZE = 432000, picture = d.logo ? `<w:p><w:pPr><w:spacing w:after="60"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${SIZE}" cy="${SIZE}"/><wp:docPr id="1" name="Logo" descr="Logo"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${SIZE}" cy="${SIZE}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>` : '';
  const body = [picture, para('Kind', run(t.kind)), para('Title', run(title)), ...meta(d).map(([k, v]) => para('Meta', run(k + ': ', GREY) + run(v))),
    para('Heading1', run(t.overview)), para('Normal', run(d.summary.overview)),
    ...LISTS.flatMap((k) => (d.summary[k].length ? [para('Heading1', run(t[k])), ...d.summary[k].map((x) => para('Bullet', run(x)))] : [])),
    ...(d.transcript?.length ? [`<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:pageBreakBefore/></w:pPr>${run(t.transcript)}</w:p>`, ...d.transcript.map((l) => para('Line', run(clock(l.at), GREY) + '<w:r><w:tab/></w:r>' + (l.speaker ? run(l.speaker + ' ', BOLD) : '') + run(l.text)))] : [])].join('\n');
  // Tahoma is on Windows and on the Mac, and has Thai letters. "cs" and "Cs" are Word's settings for scripts such as Thai.
  const FACE = '<w:rFonts w:ascii="Tahoma" w:hAnsi="Tahoma" w:eastAsia="Tahoma" w:cs="Tahoma"/>';
  const style = (id, name, p, r, extra = '') => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}${extra}<w:qFormat/><w:pPr>${p}</w:pPr><w:rPr>${FACE}${r}</w:rPr></w:style>`, sz = (n) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`;
  const styles = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${FACE}<w:color w:val="0F172A"/>${sz(20)}<w:lang w:val="en-GB" w:bidi="th-TH"/></w:rPr></w:rPrDefault></w:docDefaults>
${style('Normal', 'Normal', '<w:spacing w:after="80" w:line="300" w:lineRule="auto"/>', '')}${style('Kind', 'Kind', '<w:spacing w:after="0"/>', `${BOLD}<w:color w:val="155E6F"/>`)}${style('Title', 'Title', '<w:spacing w:after="120"/>', `${BOLD}${sz(34)}`)}${style('Meta', 'Meta', '<w:spacing w:after="20"/>', '')}
${style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="280" w:after="80"/><w:outlineLvl w:val="0"/>', `${BOLD}<w:color w:val="155E6F"/>${sz(25)}`)}${style('Bullet', 'List Bullet', '<w:keepLines/><w:numPr><w:numId w:val="1"/></w:numPr>', '')}${style('Line', 'Transcript', '<w:keepLines/><w:tabs><w:tab w:val="left" w:pos="960"/></w:tabs><w:spacing w:after="60"/><w:ind w:left="960" w:hanging="960"/>', sz(18))}${style('Footer', 'footer', '<w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs><w:spacing w:after="0"/>', `${GREY}${sz(17)}`)}</w:styles>`;
  const TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', rels = (list) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, to]) => `<Relationship Id="${id}" Type="${type}" Target="${to}"/>`).join('')}</Relationships>`;
  return zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${[['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering'], ['footer1', 'footer']].map(([f, c]) => `<Override PartName="/word/${f}.xml" ContentType="${TYPE}${c}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', rels([['rId1', REL + 'officeDocument', 'word/document.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml']])],
    ['docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title><dc:creator>Meeting demo</dc:creator></cp:coreProperties>`],
    ['word/_rels/document.xml.rels', rels([['rId1', REL + 'styles', 'styles.xml'], ['rId2', REL + 'numbering', 'numbering.xml'], ...(d.logo ? [['rId3', REL + 'image', 'media/logo.png']] : []), ['rId4', REL + 'footer', 'footer1.xml']])],
    ['word/document.xml', `${HEAD}<w:document ${W}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rId4"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/styles.xml', styles],
    ['word/numbering.xml', `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="260"/></w:pPr><w:rPr><w:color w:val="155E6F"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ['word/footer1.xml', `${HEAD}<w:ftr ${W}>${para('Footer', `${run(noteOf(d))}<w:r><w:tab/></w:r>${field('PAGE')}${run(' / ')}${field('NUMPAGES')}`)}</w:ftr>`],
    ...(d.logo ? [['word/media/logo.png', d.logo]] : []),
  ]);
}
