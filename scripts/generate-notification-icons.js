/**
 * Generates the push-notification assets referenced by the backend payload
 * (`icon` / `badge` — ver .specs/features/front-handoff-transaction-push.md).
 *
 * - public/icons/income.png   192px, full-bleed --income  + TrendingUp
 * - public/icons/expense.png  192px, full-bleed --expense + TrendingDown
 * - public/icons/bill.png     192px, full-bleed âmbar + CreditCard preto (lembrete de fatura)
 * - public/icons/badge.png     96px, silhueta branca do M "sobra" em fundo transparente
 *
 * O badge do Android é re-renderizado como máscara monocromática: só o canal
 * alpha sobrevive, por isso ele é silhueta branca sem fundo.
 *
 * Cores vindas do design system (globals.css): --income 142 76% 36%,
 * --expense 0 72% 51%. Âmbar de fatura: --series-4 (#EDA100).
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const INCOME = 'hsl(142, 76%, 36%)';
const EXPENSE = 'hsl(0, 72%, 51%)';
const BILL = '#EDA100';
const WHITE = '#ffffff';
const INK = '#0B0B0B';

// Glyphs do lucide-react (24-unit), os mesmos usados na UI para entrada/saída.
const TRENDING_UP = `
    <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
    <polyline points="16 7 22 7 22 13"/>`;

const TRENDING_DOWN = `
    <polyline points="22 17 13.5 8.5 8.5 13.5 2 6"/>
    <polyline points="16 17 22 17 22 11"/>`;

const CREDIT_CARD = `
    <rect width="20" height="14" x="2" y="5" rx="2"/>
    <line x1="2" x2="22" y1="10" y2="10"/>`;

/** Centraliza um glyph de 24 unidades ocupando 55% de um canvas 512. */
const glyph = (body, strokeWidth, color) => `
  <g transform="translate(115.2 115.2) scale(11.7333)" fill="none" stroke="${color}"
     stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${body}
  </g>`;

// M "sobra" da marca (mesmo desenho de generate-pwa-icons.js), 70% do canvas por não ter fundo.
const markSilhouette = (strokeWidth, dotRadius) => `
  <svg x="76.8" y="76.8" width="358.4" height="358.4" viewBox="3.65 4 17 17" overflow="visible"
       fill="none" stroke="${WHITE}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 19V6l7 8 7-8v7"/>
    <circle cx="19" cy="18" r="${dotRadius}" fill="${WHITE}" stroke="none"/>
  </svg>`;

const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${body}</svg>`;

const filled = (color, body, glyphColor = WHITE) =>
  wrap(`<rect width="512" height="512" fill="${color}"/>${glyph(body, 2.4, glyphColor)}`);

const targets = [
  { svg: filled(INCOME, TRENDING_UP), size: 192, out: '../public/icons/income.png' },
  { svg: filled(EXPENSE, TRENDING_DOWN), size: 192, out: '../public/icons/expense.png' },
  { svg: filled(BILL, CREDIT_CARD, INK), size: 192, out: '../public/icons/bill.png' },
  { svg: wrap(markSilhouette(3.4, 2.1)), size: 96, out: '../public/icons/badge.png' },
];

async function run() {
  fs.mkdirSync(path.join(__dirname, '../public/icons'), { recursive: true });

  for (const { svg, size, out } of targets) {
    await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(__dirname, out));
    console.log(`✅ ${out} (${size}x${size})`);
  }

  console.log('🎉 Notification icons generated');
}

run().catch((e) => {
  console.error('❌', e);
  process.exit(1);
});
