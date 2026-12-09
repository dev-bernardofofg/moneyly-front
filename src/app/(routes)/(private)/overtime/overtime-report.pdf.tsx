import type { OvertimeReportProps } from '@/types/routes-overtime.type';
import { FN_UTILS_DATE } from '@/lib/date';
import { FN_UTILS_NUMBERS } from '@/lib/number';
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  formatHoursLong,
  overtimeReportTotals,
  reportPeriodLabel,
} from './overtime-report.helpers';
import {
  FONT_BOLD,
  FONT_FAMILY,
  FONT_REGULAR,
  FONT_SEMIBOLD,
  INK,
  LINE,
  MUTED,
  RULE,
  SOFT,
  WHITE,
  ZEBRA,
} from './overtime-report.constant';

const money = FN_UTILS_NUMBERS.formatCurrency;

const styles = StyleSheet.create({
  page: { paddingTop: 0, paddingBottom: 48, fontFamily: FONT_FAMILY, fontSize: 9, color: INK },
  header: {
    borderBottomWidth: 4,
    borderBottomColor: RULE,
    paddingHorizontal: 36,
    paddingVertical: 22,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 30, height: 30, marginRight: 10 },
  brandName: { fontSize: 18, fontWeight: FONT_SEMIBOLD, color: INK },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { fontSize: 11, fontWeight: FONT_SEMIBOLD, color: INK },
  headerSub: { fontSize: 9, color: MUTED, marginTop: 2 },
  body: { paddingHorizontal: 36, paddingTop: 8 },
  owner: { fontSize: 10, color: MUTED, marginBottom: 14 },
  cards: { flexDirection: 'row', marginBottom: 20 },
  card: {
    flex: 1,
    backgroundColor: SOFT,
    borderRadius: 8,
    padding: 12,
    marginRight: 10,
  },
  cardLast: { marginRight: 0 },
  cardLabel: { fontSize: 8, color: MUTED, textTransform: 'uppercase', letterSpacing: 0.6 },
  cardValue: { fontSize: 16, fontWeight: FONT_SEMIBOLD, color: INK, marginTop: 4 },
  cardHint: { fontSize: 8, color: MUTED, marginTop: 2 },
  sectionTitle: {
    fontSize: 10,
    fontWeight: FONT_SEMIBOLD,
    color: INK,
    marginBottom: 6,
    marginTop: 4,
  },
  table: { borderRadius: 6, borderWidth: 1, borderColor: LINE, marginBottom: 18 },
  row: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 8 },
  rowAlt: { backgroundColor: ZEBRA },
  headRow: { backgroundColor: INK },
  headCell: { color: WHITE, fontWeight: FONT_SEMIBOLD, fontSize: 8 },
  totalRow: { backgroundColor: SOFT, borderTopWidth: 1, borderTopColor: RULE },
  totalCell: { fontWeight: FONT_SEMIBOLD, color: INK },
  date: { width: '13%' },
  company: { width: '22%' },
  time: { width: '15%' },
  description: { width: '22%', color: MUTED },
  hours: { width: '13%', textAlign: 'right' },
  amount: { width: '15%', textAlign: 'right' },
  companyName: { width: '46%' },
  companyCount: { width: '16%', textAlign: 'right' },
  companyHours: { width: '19%', textAlign: 'right' },
  companyAmount: { width: '19%', textAlign: 'right' },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: MUTED,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingTop: 6,
  },
});

export const OvertimeReportDocument = ({
  records,
  month,
  year,
  ownerName,
  companyName,
  logoSrc,
}: OvertimeReportProps) => {
  const totals = overtimeReportTotals(records);
  const period = reportPeriodLabel(month, year);
  const sorted = [...records].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  return (
    <Document title={`Horas extras · ${period}`} author="Moneyly">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View style={styles.brand}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não aceita alt */}
            <Image src={logoSrc} style={styles.logo} />
            <Text style={styles.brandName}>Moneyly</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerTitle}>Relatório de horas extras</Text>
            <Text style={styles.headerSub}>
              {period}
              {companyName ? ` · ${companyName}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          {ownerName && <Text style={styles.owner}>{ownerName}</Text>}

          <View style={styles.cards}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Total de horas</Text>
              <Text style={styles.cardValue}>{formatHoursLong(totals.hours)}</Text>
              <Text style={styles.cardHint}>
                {totals.hours.toFixed(2).replace('.', ',')} h decimais
              </Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Valor total do mês</Text>
              <Text style={styles.cardValue}>{money(totals.amount)}</Text>
              <Text style={styles.cardHint}>{period}</Text>
            </View>
            <View style={[styles.card, styles.cardLast]}>
              <Text style={styles.cardLabel}>Registros</Text>
              <Text style={styles.cardValue}>{records.length}</Text>
              <Text style={styles.cardHint}>
                {totals.byCompany.length} {totals.byCompany.length === 1 ? 'empresa' : 'empresas'}
              </Text>
            </View>
          </View>

          {totals.byCompany.length > 1 && (
            <>
              <Text style={styles.sectionTitle}>Por empresa</Text>
              <View style={styles.table}>
                <View style={[styles.row, styles.headRow]}>
                  <Text style={[styles.companyName, styles.headCell]}>Empresa</Text>
                  <Text style={[styles.companyCount, styles.headCell]}>Registros</Text>
                  <Text style={[styles.companyHours, styles.headCell]}>Horas</Text>
                  <Text style={[styles.companyAmount, styles.headCell]}>Valor</Text>
                </View>
                {totals.byCompany.map((company, index) => {
                  const rowStyle = index % 2 ? [styles.row, styles.rowAlt] : [styles.row];
                  return (
                    <View key={company.name} style={rowStyle}>
                      <Text style={styles.companyName}>{company.name}</Text>
                      <Text style={styles.companyCount}>{company.count}</Text>
                      <Text style={styles.companyHours}>{formatHoursLong(company.hours)}</Text>
                      <Text style={styles.companyAmount}>{money(company.amount)}</Text>
                    </View>
                  );
                })}
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>Registros</Text>
          <View style={styles.table}>
            <View style={[styles.row, styles.headRow]} fixed>
              <Text style={[styles.date, styles.headCell]}>Data</Text>
              <Text style={[styles.company, styles.headCell]}>Empresa</Text>
              <Text style={[styles.time, styles.headCell]}>Horário</Text>
              <Text style={[styles.description, styles.headCell]}>Descrição</Text>
              <Text style={[styles.hours, styles.headCell]}>Horas</Text>
              <Text style={[styles.amount, styles.headCell]}>Valor</Text>
            </View>
            {sorted.map((record, index) => {
              const rowStyle = index % 2 ? [styles.row, styles.rowAlt] : [styles.row];
              let description = '—';
              if (record.description != null) description = record.description;
              return (
                <View key={record.id} style={rowStyle} wrap={false}>
                  <Text style={styles.date}>
                    {FN_UTILS_DATE.formatInBusinessTZ(record.startTime, 'dd/MM/yyyy')}
                  </Text>
                  <Text style={styles.company}>{record.company.name}</Text>
                  <Text style={styles.time}>
                    {FN_UTILS_DATE.formatInBusinessTZ(record.startTime, 'HH:mm')}–
                    {FN_UTILS_DATE.formatInBusinessTZ(record.endTime, 'HH:mm')}
                  </Text>
                  <Text style={styles.description}>{description}</Text>
                  <Text style={styles.hours}>{formatHoursLong(Number(record.hoursWorked))}</Text>
                  <Text style={styles.amount}>{money(record.amount)}</Text>
                </View>
              );
            })}
            <View style={[styles.row, styles.totalRow]} wrap={false}>
              <Text style={[styles.date, styles.totalCell]}>Total</Text>
              <Text style={styles.company} />
              <Text style={styles.time} />
              <Text style={styles.description} />
              <Text style={[styles.hours, styles.totalCell]}>{formatHoursLong(totals.hours)}</Text>
              <Text style={[styles.amount, styles.totalCell]}>{money(totals.amount)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            Gerado pelo Moneyly em{' '}
            {FN_UTILS_DATE.formatInBusinessTZ(new Date().toISOString(), "dd/MM/yyyy 'às' HH:mm")}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};
