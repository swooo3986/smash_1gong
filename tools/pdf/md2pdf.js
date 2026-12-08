// Minimal markdown -> PDF for the 기획서 (headings, paragraphs, bullets, numbered lists, tables, **bold**).
const fs = require('fs');
const PDFDocument = require('pdfkit');
const [,, src, out] = process.argv;
const F = __dirname + '/fonts/NanumGothic-';
const ACCENT = '#D9480F', INK = '#1F2328', MUTED = '#57606A', LINE = '#D0D7DE', ZEBRA = '#F6F8FA';

const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 56, right: 56 }, bufferPages: true,
  info: { Title: '제1공학관 부수기 기획서' } });
doc.registerFont('R', F + 'Regular.ttf'); doc.registerFont('B', F + 'Bold.ttf'); doc.registerFont('X', F + 'ExtraBold.ttf');
doc.pipe(fs.createWriteStream(out));
const W = doc.page.width - 112, L = 56;

function ensure(h) { if (doc.y + h > doc.page.height - 56) doc.addPage(); }
// render text with **bold** runs
function rich(text, opts = {}, size = 10.5, color = INK) {
  const parts = text.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
  doc.fontSize(size).fillColor(color);
  parts.forEach((p, i) => {
    const bold = p.startsWith('**');
    doc.font(bold ? 'B' : 'R').text(bold ? p.slice(2, -2) : p, { ...opts, continued: i < parts.length - 1, lineGap: 3 });
  });
}
const plain = t => t.replace(/\*\*/g, '');

function table(rows) {
  const cols = rows[0].length, pad = 6;
  // column widths: proportional to longest text, first col capped
  const len = rows[0].map((_, c) => Math.max(...rows.map(r => plain(r[c] || '').length)));
  let ws = len.map(l => Math.max(l, 4)); const sum = ws.reduce((a, b) => a + b, 0);
  ws = ws.map(w => w / sum * W);
  if (cols > 1) { const cap = W * 0.3; if (ws[0] > cap) { const extra = ws[0] - cap; ws[0] = cap; for (let c = 1; c < cols; c++) ws[c] += extra / (cols - 1); } }
  const minW = 60; for (let c = 0; c < cols; c++) if (ws[c] < minW) { const d = minW - ws[c]; ws[c] = minW; const big = ws.indexOf(Math.max(...ws)); ws[big] -= d; }
  const height = (r, hdr) => Math.max(...r.map((t, c) => doc.font(hdr ? 'B' : 'R').fontSize(9.5).heightOfString(plain(t || ''), { width: ws[c] - pad * 2, lineGap: 2 }))) + pad * 2;
  rows.forEach((r, i) => {
    const hdr = i === 0, h = height(r, hdr);
    ensure(hdr && rows[1] ? h + height(rows[1], false) : h); // keep header with first row
    const y = doc.y; let x = L;
    if (hdr) doc.rect(L, y, W, h).fill(ACCENT); else if (i % 2 === 0) doc.rect(L, y, W, h).fill(ZEBRA);
    r.forEach((t, c) => {
      const s = t || ''; const bold = hdr || /^\*\*.*\*\*$/.test(s.trim());
      doc.font(bold ? 'B' : 'R').fontSize(9.5).fillColor(hdr ? 'white' : INK)
        .text(plain(s), x + pad, y + pad, { width: ws[c] - pad * 2, lineGap: 2 });
      x += ws[c];
    });
    doc.moveTo(L, y + h).lineTo(L + W, y + h).lineWidth(0.5).strokeColor(LINE).stroke();
    doc.x = L; doc.y = y + h;
  });
  doc.moveDown(0.8);
}

const lines = fs.readFileSync(src, 'utf8').split('\n');
let first = true;
for (let i = 0; i < lines.length; i++) {
  const ln = lines[i];
  if (!ln.trim()) continue;
  if (ln.startsWith('# ')) { // cover
    doc.rect(0, 0, doc.page.width, 260).fill(ACCENT);
    doc.font('X').fontSize(40).fillColor('white').text(ln.slice(2), L, 120, { width: W });
    doc.y = 280; continue;
  }
  if (ln.startsWith('## ') && first) { // subtitle under cover
    doc.font('B').fontSize(13).fillColor('white').text(ln.slice(3), L, 180, { width: W }); doc.y = 290; first = false; continue;
  }
  if (ln.startsWith('## ')) {
    ensure(60); doc.moveDown(0.6);
    doc.font('X').fontSize(17).fillColor(ACCENT).text(ln.slice(3), L, doc.y, { width: W });
    doc.moveTo(L, doc.y + 2).lineTo(L + W, doc.y + 2).lineWidth(1).strokeColor(ACCENT).stroke(); doc.moveDown(0.6); continue;
  }
  if (ln.startsWith('### ')) { ensure(40); doc.moveDown(0.3); doc.font('B').fontSize(13).fillColor(INK).text(ln.slice(4), L, doc.y, { width: W }); doc.moveDown(0.3); continue; }
  if (ln.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].startsWith('|')) {
      if (!/^\|[\s:|-]+\|$/.test(lines[i])) rows.push(lines[i].split('|').slice(1, -1).map(s => s.trim()));
      i++;
    }
    i--; table(rows); continue;
  }
  const m = ln.match(/^(\s*)(- |\d+\. )(.*)$/);
  if (m) {
    const indent = m[1].length ? 16 : 0, bullet = m[2] === '- ' ? '•' : m[2].trim();
    ensure(20);
    const y = doc.y;
    doc.font('B').fontSize(10.5).fillColor(ACCENT).text(bullet, L + 4 + indent, y, { width: 18 });
    doc.x = L + 22 + indent; doc.y = y; rich(m[3], { width: W - 22 - indent }, 10.5);
    // pdfkit positions continued text at current x; reset
    doc.x = L; doc.moveDown(0.25);
    continue;
  }
  ensure(20); doc.x = L; rich(ln, { width: W }); doc.moveDown(0.5);
}
// page numbers
const range = doc.bufferedPageRange();
for (let p = 1; p < range.count; p++) {
  doc.switchToPage(p); doc.page.margins.bottom = 0; // footer sits below the margin; avoid auto page break
  doc.font('R').fontSize(8.5).fillColor(MUTED).text(`제1공학관 부수기 기획서 · ${p + 1}`, L, doc.page.height - 36, { width: W, align: 'right', lineBreak: false });
}
doc.end();
