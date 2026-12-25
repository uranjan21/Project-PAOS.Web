// Port of mobile/src/modules/career/{months,earnings,amount}.ts: pure maths, keep in step with the phone.
// Calendar helpers for career dates. Roles use month precision ("YYYY-MM"); pay records and
// learnings use days ("YYYY-MM-DD"). Day maths runs on UTC day numbers so DST never shifts a day.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function isYm(value: string | null | undefined): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isYmd(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** "2021-03-15" or "2021-03" → "2021-03"; null when neither. */
export function toYm(value: string | null | undefined): string | null {
  const ym = value?.slice(0, 7) ?? null;
  return isYm(ym) ? ym : null;
}

export function ymOf(year: number, month: number): string {
  return `${year}-${pad(month)}`;
}

export function parseYm(ym: string): { year: number; month: number } {
  return { year: Number(ym.slice(0, 4)), month: Number(ym.slice(5, 7)) };
}

/** Local calendar day of a timestamp as "YYYY-MM-DD". */
export function ymdOf(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight of a "YYYY-MM-DD" (for date pickers). */
export function ymdToTime(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).getTime();
}

/** Days since 1970-01-01 for a "YYYY-MM-DD". */
export function dayNumber(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number) as [number, number, number];
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function dayToYmd(day: number): string {
  const d = new Date(day * 86_400_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** First day of a month as a day number. */
export function monthStartDay(ym: string): number {
  return dayNumber(`${ym}-01`);
}

/** First day of the month after `ym` (exclusive end of a role that ended in `ym`). */
export function monthEndExclusiveDay(ym: string): number {
  const { year, month } = parseYm(ym);
  return Math.round(Date.UTC(year, month, 1) / 86_400_000);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** "2021-03" → "Mar 2021". */
export function monthLabel(ym: string): string {
  const { year, month } = parseYm(ym);
  return `${MONTHS[month - 1]} ${year}`;
}

/** "2021-03-15" → "15 Mar 2021". */
export function dayLabel(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "Mar 2021 – Present" / "Mar 2021 – May 2023". */
export function rangeLabel(start: string, end: string | null): string {
  return `${monthLabel(start)} – ${end ? monthLabel(end) : 'Present'}`;
}

/** Whole months from `start` to `end`, counting both months (Mar–May = 3). */
export function monthsInclusive(start: string, end: string): number {
  const a = parseYm(start);
  const b = parseYm(end);
  return Math.max(0, (b.year - a.year) * 12 + (b.month - a.month) + 1);
}

/** "2 yrs 3 mos", "1 yr", "4 mos". */
export function monthsLabel(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
  if (rest || !years) parts.push(`${rest} ${rest === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ');
}

/** Duration of a role; an open role runs to `todayYm`. */
export function durationLabel(start: string, end: string | null, todayYm: string): string {
  return monthsLabel(monthsInclusive(start, end ?? todayYm));
}

/** 5.83 → "5.8 yrs"; under a year → "8 mos". */
export function yearsLabel(years: number): string {
  if (years < 1) return monthsLabel(Math.round(years * 12));
  const rounded = Math.round(years * 10) / 10;
  return `${rounded.toFixed(rounded % 1 === 0 ? 0 : 1)} ${rounded === 1 ? 'yr' : 'yrs'}`;
}

// Career earnings maths (pure). Pay records apply from their effective date until the next record,
// the end of the role they belong to, or today, whichever comes first; gaps between jobs earn nothing.
//
// Monthly pay = take-home (`monthlyInHandPaise`) when known, otherwise fixed ÷ 12. The two are kept
// apart so the UI can say which is which. Target variable is tracked separately and never assumed
// paid; stock counts towards CTC only. One-time amounts land on their effective date.
// Partial months are pro-rated by days.


export type JobLike = {
  id: string;
  company: string;
  role: string;
  /** "YYYY-MM" */
  startDate: string;
  /** "YYYY-MM"; null while current. */
  endDate: string | null;
};

export type PayLike = {
  id: string;
  experienceId: string | null;
  /** "YYYY-MM-DD" */
  effectiveDate: string;
  reason: string;
  fixedPaise: number;
  variablePaise: number;
  stockPaise: number;
  oneTimePaise: number;
  monthlyInHandPaise: number | null;
  createdAt?: number;
};

export type Earned = {
  /** takeHome + fixedBasis + oneTime. */
  totalPaise: number;
  /** Months paid where take-home was known. */
  takeHomePaise: number;
  /** Months estimated as fixed ÷ 12 (take-home unknown). */
  fixedBasisPaise: number;
  oneTimePaise: number;
  /** Target variable for the same months: shown separately, not counted in the total. */
  targetVariablePaise: number;
};

export type PayChange<P extends PayLike = PayLike, J extends JobLike = JobLike> = {
  record: P;
  job: J | null;
  company: string | null;
  /** Annual fixed + variable + stock. */
  ctcPaise: number;
  previousCtcPaise: number | null;
  /** Change in CTC vs the previous record (0.12 = +12%); null for the first or when the previous was 0. */
  changePct: number | null;
  /** The previous record was at a different company. */
  switchedCompany: boolean;
  /** Effective after today (a planned change). */
  future: boolean;
};

export type CompanyEarnings = {
  company: string;
  earned: Earned;
  /** First pay record there ("YYYY-MM-DD"). */
  since: string;
  /** Pay rises there after joining. */
  hikes: number;
  current: boolean;
};

export type CareerEarnings<P extends PayLike = PayLike, J extends JobLike = JobLike> = {
  /** Oldest first. */
  changes: PayChange<P, J>[];
  earned: Earned;
  /** Oldest first. Records not linked to a role are grouped under "Other". */
  byCompany: CompanyEarnings[];
  /** Latest record in effect, whether or not that job is still running. */
  latest: PayChange<P, J> | null;
  /** Latest record in effect while its job is still running (null between jobs). */
  current: PayChange<P, J> | null;
  /** Company of the ongoing role (from experiences, not pay). */
  currentCompany: string | null;
  thisOrg: CompanyEarnings | null;
  /** CTC now vs the first record at the current company. */
  thisOrgGrowthPct: number | null;
  /** Latest CTC ÷ first CTC. */
  growthMultiple: number | null;
  /** Compound yearly growth from the first record to today; null under a year of history. */
  cagr: number | null;
  /** Earliest record date ("YYYY-MM-DD"). */
  firstDate: string | null;
};

export const OTHER_COMPANY = 'Other';

export const ctcOf = (p: Pick<PayLike, 'fixedPaise' | 'variablePaise' | 'stockPaise'>) => p.fixedPaise + p.variablePaise + p.stockPaise;

const companyKey = (company: string) => company.trim().toLowerCase();

const emptyEarned = (): Earned => ({ totalPaise: 0, takeHomePaise: 0, fixedBasisPaise: 0, oneTimePaise: 0, targetVariablePaise: 0 });

function addEarned(into: Earned, from: Earned): void {
  into.totalPaise += from.totalPaise;
  into.takeHomePaise += from.takeHomePaise;
  into.fixedBasisPaise += from.fixedBasisPaise;
  into.oneTimePaise += from.oneTimePaise;
  into.targetVariablePaise += from.targetVariablePaise;
}

/** Day range of a role: [first day of start month, first day after end month) — open roles run on. */
function jobDays(job: JobLike, todayExclusive: number): [number, number] {
  const end = job.endDate && toYm(job.endDate) ? monthEndExclusiveDay(toYm(job.endDate)!) : todayExclusive;
  return [monthStartDay(toYm(job.startDate) ?? job.startDate), Math.min(end, todayExclusive)];
}

/**
 * The role a pay record belongs to: its `experienceId` when that role exists, otherwise the role
 * running on its effective date (latest start wins when roles overlap).
 */
export function resolveJob<J extends JobLike>(effectiveDate: string, experienceId: string | null, jobs: readonly J[]): J | null {
  if (experienceId) {
    const linked = jobs.find((j) => j.id === experienceId);
    if (linked) return linked;
  }
  const day = dayNumber(effectiveDate);
  let best: J | null = null;
  for (const job of jobs) {
    const start = monthStartDay(toYm(job.startDate) ?? job.startDate);
    const end = job.endDate && toYm(job.endDate) ? monthEndExclusiveDay(toYm(job.endDate)!) : Infinity;
    if (day >= start && day < end && (!best || job.startDate > best.startDate)) best = job;
  }
  return best;
}

/** `monthly` paid over days [start, end), pro-rated by days within each calendar month. */
export function accrue(start: number, end: number, monthly: number): number {
  let total = 0;
  let day = start;
  while (day < end) {
    const ymd = dayToYmd(day);
    const year = Number(ymd.slice(0, 4));
    const month = Number(ymd.slice(5, 7));
    const nextMonth = Math.round(Date.UTC(year, month, 1) / 86_400_000);
    const segmentEnd = Math.min(end, nextMonth);
    total += (monthly * (segmentEnd - day)) / daysInMonth(year, month);
    day = segmentEnd;
  }
  return total;
}

function sortRecords<P extends PayLike>(pay: readonly P[]): P[] {
  return [...pay].sort((a, b) =>
    a.effectiveDate === b.effectiveDate ? (a.createdAt ?? 0) - (b.createdAt ?? 0) : a.effectiveDate < b.effectiveDate ? -1 : 1,
  );
}

/** The ongoing role (no end date) with the latest start, or null. */
export function currentJob<J extends JobLike>(jobs: readonly J[]): J | null {
  let best: J | null = null;
  for (const job of jobs) if (!job.endDate && (!best || job.startDate > best.startDate)) best = job;
  return best;
}

export function computeEarnings<P extends PayLike, J extends JobLike>(
  jobs: readonly J[],
  pay: readonly P[],
  /** "YYYY-MM-DD" */
  today: string,
): CareerEarnings<P, J> {
  const todayDay = dayNumber(today);
  const todayExclusive = todayDay + 1;
  const records = sortRecords(pay);

  // Changes and % hikes, oldest first.
  const changes: PayChange<P, J>[] = [];
  records.forEach((record, i) => {
    const job = resolveJob(record.effectiveDate, record.experienceId, jobs);
    const prev = i > 0 ? changes[i - 1] : undefined;
    const ctcPaise = ctcOf(record);
    const previousCtcPaise = prev ? prev.ctcPaise : null;
    changes.push({
      record,
      job,
      company: job?.company.trim() ?? null,
      ctcPaise,
      previousCtcPaise,
      changePct: previousCtcPaise ? ctcPaise / previousCtcPaise - 1 : null,
      switchedCompany: !!prev && (prev.company ? companyKey(prev.company) : null) !== (job ? companyKey(job.company) : null),
      future: dayNumber(record.effectiveDate) > todayDay,
    });
  });

  // Earnings per record.
  const earned = emptyEarned();
  const companies = new Map<string, CompanyEarnings>();
  const nowJob = currentJob(jobs);
  const currentKey = nowJob ? companyKey(nowJob.company) : null;

  changes.forEach((change, i) => {
    const { record, job } = change;
    const start = dayNumber(record.effectiveDate);
    const next = changes[i + 1];
    let end = Math.min(next ? dayNumber(next.record.effectiveDate) : Infinity, todayExclusive);
    if (job) end = Math.min(end, jobDays(job, todayExclusive)[1]);

    const part = emptyEarned();
    if (end > start) {
      const takeHome = record.monthlyInHandPaise !== null && record.monthlyInHandPaise !== undefined && record.monthlyInHandPaise > 0;
      const salary = Math.round(accrue(start, end, takeHome ? record.monthlyInHandPaise! : record.fixedPaise / 12));
      if (takeHome) part.takeHomePaise = salary;
      else part.fixedBasisPaise = salary;
      part.targetVariablePaise = Math.round(accrue(start, end, record.variablePaise / 12));
    }
    if (start <= todayDay) part.oneTimePaise = record.oneTimePaise;
    part.totalPaise = part.takeHomePaise + part.fixedBasisPaise + part.oneTimePaise;
    addEarned(earned, part);

    if (change.future) return;
    const name = change.company ?? OTHER_COMPANY;
    const key = change.company ? companyKey(change.company) : '\u0000other';
    let entry = companies.get(key);
    if (!entry) {
      entry = { company: name, earned: emptyEarned(), since: record.effectiveDate, hikes: 0, current: key === currentKey };
      companies.set(key, entry);
    } else if (!change.switchedCompany && record.reason !== 'correction' && change.changePct !== null && change.changePct > 0) {
      entry.hikes += 1;
    }
    entry.company = name; // latest spelling wins
    addEarned(entry.earned, part);
  });

  const inEffect = changes.filter((c) => !c.future);
  const latest = inEffect[inEffect.length - 1] ?? null;
  const latestEnded = !!latest?.job && !!latest.job.endDate && jobDays(latest.job, todayExclusive)[1] < todayExclusive;
  const current = latest && !latestEnded ? latest : null;

  const thisOrg = currentKey ? (companies.get(currentKey) ?? null) : null;
  const firstAtOrg = currentKey ? inEffect.find((c) => c.company && companyKey(c.company) === currentKey) : undefined;
  const thisOrgGrowthPct =
    current && firstAtOrg && firstAtOrg !== current && firstAtOrg.ctcPaise > 0 ? current.ctcPaise / firstAtOrg.ctcPaise - 1 : null;

  const first = inEffect.find((c) => c.ctcPaise > 0) ?? null;
  const growthMultiple = first && latest && latest !== first ? latest.ctcPaise / first.ctcPaise : null;
  const years = first ? (todayDay - dayNumber(first.record.effectiveDate)) / 365.25 : 0;
  const cagr = growthMultiple !== null && years >= 1 ? Math.pow(growthMultiple, 1 / years) - 1 : null;

  return {
    changes,
    earned,
    byCompany: [...companies.values()],
    latest,
    current,
    currentCompany: nowJob?.company.trim() ?? null,
    thisOrg,
    thisOrgGrowthPct,
    growthMultiple,
    cagr,
    firstDate: records[0]?.effectiveDate ?? null,
  };
}

/**
 * Total years worked: roles are merged where they overlap (promotions and side gigs never count
 * twice) and gaps between jobs are left out. Open roles run to today.
 */
export function yearsOfExperience(jobs: readonly JobLike[], today: string): number {
  const todayExclusive = dayNumber(today) + 1;
  const ranges = jobs
    .filter((j) => toYm(j.startDate))
    .map((j) => jobDays(j, todayExclusive))
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);
  let days = 0;
  let open: [number, number] | null = null;
  for (const [s, e] of ranges) {
    if (open && s <= open[1]) open[1] = Math.max(open[1], e);
    else {
      if (open) days += open[1] - open[0];
      open = [s, e];
    }
  }
  if (open) days += open[1] - open[0];
  return days / 365.25;
}

/** Distinct companies (case-insensitive), in the order first seen. */
export function companiesOf(jobs: readonly Pick<JobLike, 'company'>[]): string[] {
  const seen = new Map<string, string>();
  for (const j of jobs) if (j.company.trim() && !seen.has(companyKey(j.company))) seen.set(companyKey(j.company), j.company.trim());
  return [...seen.values()];
}

/** Roles grouped by company, newest company first; roles newest first within each. */
export function groupByCompany<J extends JobLike>(jobs: readonly J[]): { company: string; roles: J[]; start: string; end: string | null }[] {
  const groups = new Map<string, J[]>();
  const sorted = [...jobs].sort((a, b) => (a.startDate < b.startDate ? 1 : a.startDate > b.startDate ? -1 : 0));
  for (const job of sorted) {
    const key = companyKey(job.company);
    groups.set(key, [...(groups.get(key) ?? []), job]);
  }
  return [...groups.values()]
    .map((roles) => {
      const start = roles.reduce((min, r) => (r.startDate < min ? r.startDate : min), roles[0]!.startDate);
      const end = roles.some((r) => !r.endDate) ? null : roles.reduce((max, r) => (r.endDate! > max ? r.endDate! : max), roles[0]!.endDate!);
      return { company: roles[0]!.company.trim(), roles, start, end };
    })
    .sort((a, b) => {
      if (!a.end !== !b.end) return a.end ? 1 : -1;
      const ae = a.end ?? '9999-99';
      const be = b.end ?? '9999-99';
      return ae === be ? (a.start < b.start ? 1 : -1) : ae < be ? 1 : -1;
    });
}

/** 0.123 → "+12%", −0.05 → "−5%"; one decimal under 10%. */
export function pctLabel(pct: number): string {
  const v = pct * 100;
  const abs = Math.abs(v);
  const text = abs < 10 && Math.round(abs * 10) % 10 !== 0 ? abs.toFixed(1) : String(Math.round(abs));
  if (text === '0') return '0%';
  return `${v < 0 ? '−' : '+'}${text}%`;
}

/** 3.2 → "3.2×", 2 → "2×". */
export function multipleLabel(multiple: number): string {
  const r = Math.round(multiple * 10) / 10;
  return `${r % 1 === 0 ? r.toFixed(0) : r.toFixed(1)}×`;
}

// Lakh-friendly rupee entry for pay figures: "12.5L", "12.5 lakh", "1.2 cr", "85k", "12,50,000".


const UNITS: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  l: 1e5,
  lac: 1e5,
  lacs: 1e5,
  lakh: 1e5,
  lakhs: 1e5,
  cr: 1e7,
  crore: 1e7,
  crores: 1e7,
};

/** Rupee text → paise. `null` when empty, `NaN` when it can't be read. */
export function parseRupees(text: string): number | null {
  const clean = text.toLowerCase().replace(/[₹,\s]/g, '').replace(/^rs\.?/, '');
  if (clean === '') return null;
  const match = /^(\d+(?:\.\d+)?|\.\d+)([a-z]*)$/.exec(clean);
  if (!match) return NaN;
  const unit = match[2] ? UNITS[match[2]] : 1;
  if (unit === undefined) return NaN;
  return Math.round(Number(match[1]) * unit * 100);
}

/** Paise → editable rupee text with Indian grouping ("12,50,000"); empty for 0/null. */
export function rupeesText(paise: number | null | undefined): string {
  if (!paise) return '';
  const abs = Math.abs(Math.round(paise));
  const whole = Math.floor(abs / 100);
  const fraction = abs % 100;
  return fraction ? `${groupIndianStr(String(whole))}.${String(fraction).padStart(2, '0')}` : groupIndianStr(String(whole));
}

function groupIndianStr(digits: string): string {
  if (digits.length <= 3) return digits
  return digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + digits.slice(-3)
}
