// 2-page promo one-pager for 제1공학관 부수기.
const fs = require('fs');
const PDFDocument = require('pdfkit');
const out = process.argv[2];
const F = __dirname + '/fonts/NanumGothic-';
const OR = '#E8590C', DARK = '#16181D', CARD = '#23262E', SOFT = '#B8BCC6', CREAM = '#FFF4E6';
const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: '제1공학관 부수기 소개' } });
doc.registerFont('R', F + 'Regular.ttf'); doc.registerFont('B', F + 'Bold.ttf'); doc.registerFont('X', F + 'ExtraBold.ttf');
doc.pipe(fs.createWriteStream(out));
const PW = doc.page.width, PH = doc.page.height, M = 44, W = PW - M * 2;

function card(x, y, w, h, title, body, accent = OR) {
  doc.roundedRect(x, y, w, h, 10).fill(CARD);
  doc.rect(x, y + 14, 4, 22).fill(accent);
  doc.font('X').fontSize(14).fillColor('white').text(title, x + 16, y + 16, { width: w - 28 });
  doc.font('R').fontSize(9.8).fillColor(SOFT).text(body, x + 16, doc.y + 6, { width: w - 28, lineGap: 3 });
}

// ---------- page 1 ----------
doc.rect(0, 0, PW, PH).fill(DARK);
// cracked-building motif: floor stack on the right
const bx = PW - M - 150, by = 70, fh = 22;
for (let f = 10; f >= 1; f--) {
  const y = by + (10 - f) * (fh + 3);
  const broken = [9, 8, 5].includes(f);
  doc.rect(bx + (broken ? 8 : 0), y, broken ? 120 : 150, fh).fill(f === 7 ? OR : f === 2 ? '#3B5BDB' : f === 1 ? '#2B2F38' : '#343842');
  if (broken) { doc.polygon([bx + 128, y], [bx + 150, y + 6], [bx + 138, y + fh]).fill('#343842'); }
  doc.font('B').fontSize(8.5).fillColor(f === 7 ? 'white' : SOFT).text(`${f}F`, bx + 14, y + 6.5, { lineBreak: false });
  const tag = { 7: '시작', 2: '출입구', 1: '???' }[f];
  if (tag) doc.font('B').fontSize(8.5).fillColor('white').text(tag, bx + 46, y + 6.5, { lineBreak: false });
}
doc.font('B').fontSize(11).fillColor(OR).text('1공 학부생 전용 · 무료 웹 게임', M, 78);
doc.font('X').fontSize(46).fillColor('white').text('제1공학관', M, 102, { lineBreak: false });
doc.font('X').fontSize(46).fillColor(OR).text('부수기', M, 156);
doc.font('B').fontSize(14).fillColor('white').text('시험지를 털고, 성적을 고치고,\n1공을 부수고, 탈출하라.', M, doc.y + 14, { width: 300, lineGap: 4 });
doc.font('R').fontSize(10.5).fillColor(SOFT).text('링크 하나로 폰과 PC에서 바로. 설치도 로그인도 없음. 한 판 15분 남짓.', M, doc.y + 10, { width: 340 });

// hook strip
const hy = 360;
doc.rect(0, hy, PW, 74).fill(OR);
doc.font('X').fontSize(17).fillColor('white').text('"잡히면 학부연구생. 또 잡히면 대학원생. 그럼 끝이다."', M, hy + 18, { width: W, align: 'center' });
doc.font('R').fontSize(10).fillColor(CREAM).text('3번 잡히면 대학원 진학 엔딩. 축하합니다… 5년 뒤에 뵙겠습니다.', M, hy + 46, { width: W, align: 'center' });

// feature cards 2x2
const cy = 470, cw = (W - 14) / 2, ch = 112;
card(M, cy, cw, ch, '경비원은 절대 못 때린다', '배트도 폭탄도 소화기도 안 통한다. 정전돼도 손전등으로 찾아온다. 피하는 수밖에 없다. 교수님은… 1공이 좀 부서지고 나면 얘기가 다르다.');
card(M + cw + 14, cy, cw, ch, '훔치는 방법은 네 마음대로', '그냥 들고 튈까, 복사하고 돌려놓을까, 직접 외울까, 사진 찍을까. 셔터음은 조심하자. 빠름, 조용함, 정확함 중 두 개만 고를 수 있다.');
card(M, cy + ch + 14, cw, ch, '과목마다 성적이 다르다', '공수는 망했고 회로는 애매하고… 소문은 틀릴 수 있다. 행정실에서 고칠까, 교수님 연구실을 날려 버릴까? 장학금은 평균 학점이 정한다.');
card(M + cw + 14, cy + ch + 14, cw, ch, '1공 그 자체', '안 오는 엘리베이터, 공지 들으라고 붙잡는 학생회, 피난처 과방, 흡연장 테라스, 그리고 아무도 모르는 1층.');

doc.font('R').fontSize(8.5).fillColor('#6B7080').text('제1공학관 부수기 · 학부생들끼리 웃자고 만드는 비공식 팬 게임입니다. 등장하는 교수님은 모두 가상 인물입니다.', M, PH - 40, { width: W, align: 'center' });

// ---------- page 2 ----------
doc.addPage({ size: 'A4', margin: 0 });
doc.rect(0, 0, PW, PH).fill(DARK);
doc.font('X').fontSize(24).fillColor('white').text('이렇게 플레이한다', M, 50);
const steps = [
  ['7층에서 시작', '위아래 10개 층을 자유롭게.'],
  ['정보를 모은다', '소문, 족보, 시험지, 성적 파일.'],
  ['과목마다 결정', '고치기 / 폭파 / 그냥 두기.'],
  ['탈출한다', '부순 만큼 탈출 루트가 바뀐다.'],
];
const sw = (W - 3 * 10) / 4;
steps.forEach(([t, b], i) => {
  const x = M + i * (sw + 10), y = 96;
  doc.roundedRect(x, y, sw, 96, 10).fill(CARD);
  doc.font('X').fontSize(22).fillColor(OR).text(String(i + 1), x + 12, y + 10);
  doc.font('B').fontSize(11.5).fillColor('white').text(t, x + 12, y + 42, { width: sw - 24 });
  doc.font('R').fontSize(9).fillColor(SOFT).text(b, x + 12, doc.y + 4, { width: sw - 24 });
});

doc.font('X').fontSize(18).fillColor('white').text('무기는 1공에 다 있다', M, 220);
const tools = [['야구배트', '기본기. 시끄럽다.'], ['전공책', '두꺼워서 조용히 세다.'], ['유선 마우스', '던지고, 당겨서, 다시 잡는다.'], ['공학용 계산기', '연사.'], ['소화기', '연막 또는 둔기.'], ['레포트 폭탄', '밤샘 과제의 위력.']];
const tw = (W - 2 * 10) / 3;
tools.forEach(([t, b], i) => {
  const x = M + (i % 3) * (tw + 10), y = 254 + Math.floor(i / 3) * 56;
  doc.roundedRect(x, y, tw, 46, 8).fill(CARD);
  doc.font('B').fontSize(11).fillColor(OR).text(t, x + 12, y + 9, { width: tw - 24 });
  doc.font('R').fontSize(9).fillColor(SOFT).text(b, x + 12, y + 26, { width: tw - 24 });
});

doc.font('X').fontSize(18).fillColor('white').text('비장의 수', M, 384);
const tricks = [
  ['실내 흡연', '교수님 대부분 기절. 단, 1분 뒤 경비원 출동.'],
  ['동아리 찬스', '선배들이 복도를 막아 준다. 한 판에 두 번.'],
  ['동기 매수', '정찰해서 DM으로 알려 준다. 대신 동기 것도 해 줘야 한다.'],
  ['화재경보', '전층 대혼란. 한 판에 딱 한 번.'],
];
tricks.forEach(([t, b], i) => {
  const x = M + (i % 2) * (cw + 14), y = 418 + Math.floor(i / 2) * 58;
  doc.roundedRect(x, y, cw, 50, 8).fill(CARD);
  doc.font('B').fontSize(11).fillColor('white').text(t, x + 14, y + 9, { width: cw - 28 });
  doc.font('R').fontSize(9).fillColor(SOFT).text(b, x + 14, y + 27, { width: cw - 20, lineBreak: false });
});
doc.font('R').fontSize(9.5).fillColor(SOFT).text('폰 배터리가 0%면 사진도, 동아리도, DM도 끝. 충전은 과방에서.', M, 538, { width: W });

// endings
doc.font('X').fontSize(18).fillColor('white').text('당신의 엔딩은?', M, 574);
const ends = [['4.0+', '전액 장학금', OR], ['3.5+', '반액 장학금', '#F08C00'], ['3.0+', '국가장학금만', '#868E96'], ['3.0 미만', '학자금 없음', '#495057'], ['3번 잡힘', '대학원 진학', '#C92A2A']];
const ew = (W - 4 * 8) / 5;
ends.forEach(([g, t, c], i) => {
  const x = M + i * (ew + 8), y = 608;
  doc.roundedRect(x, y, ew, 70, 8).fill(c);
  doc.font('X').fontSize(15).fillColor('white').text(g, x, y + 14, { width: ew, align: 'center' });
  doc.font('B').fontSize(9.5).fillColor('white').text(t, x, y + 42, { width: ew, align: 'center' });
});

doc.font('B').fontSize(11).fillColor('white').text('도전과제', M, 700);
doc.font('R').fontSize(9.5).fillColor(SOFT).text('완전범죄 · F 받고도 장학금 · 경청의 달인 · 골초 · 1층의 비밀 · 무너지는 1공 · 문 열리자마자 · 석사 입학 …', M, 718, { width: W });

doc.rect(0, PH - 96, PW, 96).fill(OR);
doc.font('X').fontSize(20).fillColor('white').text('곧 공개. 링크 받으면 바로 한 판.', M, PH - 72, { width: W, align: 'center' });
doc.font('R').fontSize(10).fillColor(CREAM).text('무료 · 설치 없음 · 폰과 PC 모두', M, PH - 42, { width: W, align: 'center' });
doc.end();
