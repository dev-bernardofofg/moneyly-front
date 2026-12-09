import { Font } from '@react-pdf/renderer';
import { FONT_BOLD, FONT_FAMILY, FONT_REGULAR, FONT_SEMIBOLD } from './overtime-report.constant';

// react-pdf não lê woff2 nem fonte variável: TTF estáticos em public/fonts/outfit.
export const registerReportFonts = (origin: string) =>
  Font.register({
    family: FONT_FAMILY,
    fonts: [FONT_REGULAR, FONT_SEMIBOLD, FONT_BOLD].map((fontWeight) => ({
      src: `${origin}/fonts/outfit/Outfit-${fontWeight}.ttf`,
      fontWeight,
    })),
  });
