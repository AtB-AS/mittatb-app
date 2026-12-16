import {Language, TranslateFunction, dictionary} from '@atb/translations';
import {
  Day,
  FormatOptions,
  Locale,
  RoundingMethod,
  addHours,
  addMinutes as fnsAddMinutes,
  differenceInCalendarDays,
  differenceInMinutes,
  differenceInSeconds,
  format as fnsFormat,
  isAfter as fnsIsAfter,
  isBefore as fnsIsBefore,
  isEqual,
  getHours,
  getMinutes,
  getSeconds,
  isPast,
  isSameDay as isSameDayInternal,
  isSameYear,
  isToday,
  isWithinInterval,
  parse,
  parseISO,
  roundToNearestMinutes,
  set,
  startOfDay,
  isValid,
  intervalToDuration,
  parseJSON as parseJSONDate,
  isFuture,
} from 'date-fns';
import {
  FormatOptionsWithTZ,
  formatInTimeZone,
  fromZonedTime,
  toZonedTime,
  getTimezoneOffset,
} from 'date-fns-tz';
import {enGB as en, nb} from 'date-fns/locale';
import humanizeDuration from 'humanize-duration';

export {daysInWeek} from 'date-fns/constants';
export type {Day} from 'date-fns';

import {
  parse as parseIso8601Duration,
  toSeconds as toSecondsIso8601Duration,
} from 'iso8601-duration';
import {ONE_MINUTE_MS} from '@atb/utils/durations';

const CET = 'Europe/Oslo';

/**
 * Wrapped default formatting to take CET timezone into account
 * should be used instead of normal format function from date-fns
 *
 * @param date Date to format
 * @param formatStr Format string
 * @param options options with if time zone should not be considered
 * @returns formatted date
 */
function format(
  date: string | number | Date,
  formatStr: string,
  options?: FormatOptions & {ignoreTimeZone?: boolean},
) {
  if (options?.ignoreTimeZone) {
    return fnsFormat(date, formatStr, options);
  } else {
    return formatInTimeZone(date, CET, formatStr, {
      ...options,
      timeZone: CET,
    } as FormatOptionsWithTZ);
  }
}

const humanizer = humanizeDuration.humanizer({});

export const parseDate = (d: string) => parseISO(d);

function parseIfNeeded(a: string | Date): Date {
  return a instanceof Date ? a : parseISO(a);
}

export function iso8601DurationToSeconds(iso8601Duration: string) {
  return toSecondsIso8601Duration(parseIso8601Duration(iso8601Duration));
}

export function secondsToDurationShort(
  seconds: number,
  language: Language,
): string {
  return getShortHumanizer(seconds * 1000, language, {
    units: ['d', 'h', 'm'],
    round: true,
    conjunction: ' ',
  });
}

// Translates seconds to minutes without postfix. Returns minimum 1
export function secondsToMinutes(seconds: number): string {
  return Math.max(Math.round(seconds / 60), 1).toString();
}

export function secondsToMinutesShort(
  seconds: number,
  language: Language,
): string {
  return getShortHumanizer(seconds * 1000, language, {
    units: ['m'],
    round: true,
  });
}

export function secondsToMinutesLong(
  seconds: number,
  language: Language,
): string {
  return getHumanizer(seconds * 1000, language, {
    units: ['m'],
    round: true,
  });
}

export function secondsToDuration(
  seconds: number,
  language: Language,
  opts?: humanizeDuration.Options,
): string {
  const currentLanguage = language === Language.English ? 'en' : 'no';
  const value = Math.max(seconds, 0);

  return humanizeDuration(value * 1000, {
    units: ['d', 'h', 'm'],
    round: true,
    language: currentLanguage,
    ...opts,
  });
}

/**
 *
 * @param start The start date of the interval
 * @param end The end date of the interval
 * @returns A formatted string representing the time between the two dates in the format hh:mm:ss if the interval is over 60 min and mm:ss if the interval is under 60 min.
 */
export const getTimeBetweenFormatted = (start: Date, end: Date) => {
  const {
    hours = 0,
    minutes = 0,
    seconds = 0,
  } = intervalToDuration({
    start: start,
    end: end,
  });

  const formatWithZero = (value: number) => String(value).padStart(2, '0');
  const minusPrefix = start.getTime() > end.getTime() ? '-' : '';
  const hourPrefix = hours > 0 ? formatWithZero(hours) + ':' : '';

  if (hours === 0 && minutes === 0 && seconds === 0) {
    return '00:00';
  }

  return `${minusPrefix}${hourPrefix}${formatWithZero(
    Math.abs(minutes),
  )}:${formatWithZero(Math.abs(seconds))}`;
};

/**
 * Return seconds between start and end. If end is before start the returned
 * value will be negative.
 */
export function secondsBetween(
  start: string | Date,
  end: string | Date,
): number {
  const parsedStart = parseIfNeeded(start);
  const parsedEnd = parseIfNeeded(end);
  return differenceInSeconds(parsedEnd, parsedStart);
}

/**
 * Return minutes between start and end, rounded down. If end is before start,
 * the returned value will be negative.
 */
export function minutesBetween(
  start: string | Date,
  end: string | Date,
): number {
  const parsedStart = parseIfNeeded(start);
  const parsedEnd = parseIfNeeded(end);
  return differenceInMinutes(parsedEnd, parsedStart);
}

/**
 * Arrivals round up and departures round down, so a transfer of a few seconds
 * within the same minute reads as the connection leaving before the arrival.
 * Round the arrival down in that case, and both then show the same minute.
 *
 * Only when rounding is the whole problem. A genuinely missed connection keeps
 * rounding up, so it still looks missed.
 */
export function arrivalRoundingMethod(
  arrival: string | Date,
  nextDeparture: string | Date | undefined,
): RoundingMethod {
  if (!nextDeparture) return 'ceil';

  const arrivalTime = parseIfNeeded(arrival);
  const departureTime = parseIfNeeded(nextDeparture);
  if (arrivalTime > departureTime) return 'ceil';

  // Rounded the way `formatToClock` will, so the decision matches the display.
  const roundedArrival = roundToNearestMinutes(arrivalTime, {
    roundingMethod: 'ceil',
  });
  const roundedDeparture = roundToNearestMinutes(departureTime, {
    roundingMethod: 'floor',
  });
  return roundedArrival > roundedDeparture ? 'floor' : 'ceil';
}

export function formatToClock(
  isoDate: string | Date,
  language: Language,
  roundingMethod: RoundingMethod,
  showSeconds?: boolean,
) {
  const parsed = parseIfNeeded(isoDate);
  const rounded = !showSeconds
    ? roundToNearestMinutes(parsed, {roundingMethod})
    : parsed;
  const seconds = showSeconds ? ':' + format(parsed, 'ss') : '';

  return formatLocaleTime(rounded, language) + seconds;
}

/**
 * Either show clock or relative time (X min) if below threshold specified by
 * second argument.
 *
 * @param isoDate date to format as clock or relative time
 * @param now the time to calculate relative time from
 * @param minuteLimit threshold in minutes for when to show relative time
 */

export function formatToClockOrRelativeMinutes(
  isoDate: string | Date,
  language: Language,
  nowText: string,
  now: number = Date.now(),
  minuteThreshold: number = 9,
  showClockForPast: boolean = false,
) {
  const parsed = parseIfNeeded(isoDate);
  const diff = secondsBetween(new Date(now), parsed);
  const relativeTime = getClockOrRelativeMinutes(
    diff,
    minuteThreshold,
    showClockForPast,
  );

  if (relativeTime === 'clock') {
    return formatLocaleTime(parsed, language);
  }

  if (relativeTime === 'now') {
    return nowText;
  }

  return secondsToMinutesShort(relativeTime * 60, language);
}

/**
 * Get what formatToClockOrRelativeMinutes shows for a time the given number
 * of seconds from now: the clock, "now", or the number of relative minutes.
 * With showClockForPast, times more than a minute in the past show the clock
 * instead of "now", e.g. for departures that have already left.
 */
export function getClockOrRelativeMinutes(
  seconds: number,
  minuteThreshold: number = 9,
  showClockForPast: boolean = false,
): 'clock' | 'now' | number {
  if (seconds / 60 >= minuteThreshold) return 'clock';
  if (showClockForPast && seconds / 60 < -1) return 'clock';
  if (seconds / 60 <= 1) return 'now';
  return Math.round(seconds / 60);
}

/**
 * Either show clock or long relative time (X minutes) if below threshold
 * specified by second argument.
 *
 * @param isoDate date to format as clock or relative time
 * @param minuteLimit threshold in minutes for when to show relative time
 */
export function formatToClockOrLongRelativeMinutes(
  isoDate: string | Date,
  language: Language,
  now: string,
  minuteThreshold: number = 9,
  showClockForPast: boolean = false,
) {
  const parsed = parseIfNeeded(isoDate);
  const diff = secondsBetween(new Date(), parsed);

  if (diff / 60 >= minuteThreshold || (showClockForPast && diff / 60 < -1)) {
    return formatLocaleTime(parsed, language);
  }

  if (diff / 60 <= 1) {
    return now;
  }

  return secondsToMinutesLong(diff, language);
}

export function isRelativeButNotNow(
  isoDate: string | Date,
  minuteThreshold: number = 9,
) {
  const parsed = parseIfNeeded(isoDate);
  const diff = secondsBetween(new Date(), parsed);

  return !(diff / 60 >= minuteThreshold || diff / 60 <= 1);
}

type LocalTimeFormatOptions = {
  ignoreTimeZone: boolean;
};

/**
 * Formats date or string to HH:mm format, with optional time zone consideration
 *
 * @param date Date to format
 * @param _language @deprecated No longer in use
 * @param options if time zone should not be considered
 * @returns
 */
export function formatLocaleTime(
  date: Date | string,
  _language: Language,
  options?: LocalTimeFormatOptions,
) {
  return format(parseIfNeeded(date), 'HH:mm', options);
}

export function isInThePast(isoDate: string | Date) {
  return isPast(parseIfNeeded(isoDate));
}

export function isInTheFuture(isoDate: string | Date) {
  return isFuture(parseIfNeeded(isoDate));
}

export const isBetween = (
  date: string | Date,
  startDate: string | Date,
  endDate: string | Date,
) => isAfter(date, startDate) && isBefore(date, endDate);

export const isAfter = (date: string | Date, dateToCompare: string | Date) =>
  fnsIsAfter(parseIfNeeded(date), parseIfNeeded(dateToCompare));

export const isEqualOrAfter = (
  date: string | Date,
  dateToCompare: string | Date,
) =>
  isEqual(parseIfNeeded(date), parseIfNeeded(dateToCompare)) ||
  isAfter(date, dateToCompare);

export const isBefore = (date: string | Date, dateToCompare: string | Date) =>
  fnsIsBefore(parseIfNeeded(date), parseIfNeeded(dateToCompare));

export function isNumberOfMinutesInThePast(
  isoDate: string | Date,
  minutes: number,
  now?: number,
) {
  const seconds = minutes * 60;
  const nowDate = new Date(now ?? Date.now());
  const difference = differenceInSeconds(parseIfNeeded(isoDate), nowDate);
  return difference <= -seconds;
}

export function formatToLongDateTime(
  isoDate: string | Date,
  language: Language,
  fullMonthName?: boolean,
) {
  const parsed = parseIfNeeded(isoDate);
  if (isSameDay(parsed, new Date())) {
    return formatToClock(parsed, language, 'floor');
  }
  if (fullMonthName) {
    return format(
      parsed,
      isSameYear(parsed, new Date())
        ? 'dd. MMMM, HH:mm'
        : 'dd. MMMM yyyy, HH:mm',
      {locale: languageToLocale(language)},
    );
  }
  if (isSameYear(parsed, new Date())) {
    return formatToShortDateTimeWithoutYear(parsed, language);
  }
  return fullDateTime(parsed, language);
}

export function formatToShortDateTimeWithoutYear(
  isoDate: string | Date,
  language: Language,
) {
  const parsed = parseIfNeeded(isoDate);
  if (isSameDay(parsed, new Date())) {
    return formatToClock(parsed, language, 'floor');
  }
  return format(parsed, 'dd. MMM HH:mm', {
    locale: languageToLocale(language),
  });
}

function formatToShortDateTimeWithoutYearWithAtTime(
  isoDate: string | Date,
  t: TranslateFunction,
  language: Language,
) {
  const parsed = parseIfNeeded(isoDate);
  const hourTime =
    t(dictionary.date.atTime) + ' ' + formatToClock(parsed, language, 'floor');
  if (isSameDay(parsed, new Date())) {
    return hourTime;
  } else {
    return (
      format(parsed, 'dd. MMM', {
        locale: languageToLocale(language),
      }) +
      ' ' +
      hourTime
    );
  }
}

export function formatToShortDateTimeWithRelativeDayNames(
  fromDate: string | Date,
  toDate: string | Date,
  t: TranslateFunction,
  language: Language,
) {
  const daysDifference = daysBetween(fromDate, toDate);

  let formattedTime = formatToShortDateTimeWithoutYearWithAtTime(
    toDate,
    t,
    language,
  );
  if (Math.abs(daysDifference) < 3) {
    formattedTime =
      t(dictionary.date.relativeDayNames(daysDifference)) + ' ' + formattedTime;
  }
  return formattedTime;
}

export function fullDateTime(isoDate: string | Date, language: Language) {
  const parsed = parseIfNeeded(isoDate);
  return format(parsed, 'dd. MMM yyyy, HH:mm', {
    locale: languageToLocale(language),
  });
}

export function formatToDate(date: Date | string, language: Language) {
  return format(parseIfNeeded(date), 'dd. MMMM', {
    locale: languageToLocale(language),
  });
}

export function formatToShortDate(date: Date | string, language: Language) {
  return format(parseIfNeeded(date), 'dd. MMM', {
    locale: languageToLocale(language),
  });
}

export function formatToShortDateWithYear(
  date: Date | string,
  language: Language,
) {
  return format(parseIfNeeded(date), 'dd.MM.yy', {
    locale: languageToLocale(language),
  });
}

export function formatToShortDateWithFullYear(
  date: Date | string,
  language: Language,
) {
  return format(parseIfNeeded(date), 'dd.MM.yyyy', {
    locale: languageToLocale(language),
  });
}

export function formatToSimpleDate(date: Date | string, language: Language) {
  return format(parseIfNeeded(date), 'do MMMM', {
    locale: languageToLocale(language),
  });
}

/** "Monday January 1st" in English and "mandag 1. januar" in Bokmål */
export function formatToDateWithDayOfWeek(
  date: Date | string,
  language: Language,
) {
  const formatString =
    language === Language.English ? 'EEEE MMMM do' : 'EEEE do MMMM';
  return format(parseIfNeeded(date), formatString, {
    locale: languageToLocale(language),
  });
}

export function formatToVerboseFullDate(
  date: Date | string,
  language: Language,
) {
  return format(parseIfNeeded(date), 'do MMMM yyyy', {
    locale: languageToLocale(language),
  });
}

export function formatToVerboseDateTime(
  date: Date | string,
  language: Language,
) {
  const at =
    language === Language.English
      ? 'at'
      : Language.Nynorsk
        ? 'klokka'
        : 'klokken';

  const dateString = format(parseIfNeeded(date), 'do MMMM', {
    locale: languageToLocale(language),
  });
  const timeString = format(parseIfNeeded(date), 'HH:mm', {
    locale: languageToLocale(language),
  });

  return isToday(parseIfNeeded(date))
    ? `${timeString}`
    : `${dateString} ${at} ${timeString}`;
}

export const isWithin24Hours = (
  dateLeft: Date | string,
  dateRight: Date | string,
) => {
  const leftParsed = parseIfNeeded(dateLeft);
  const rightParsed = parseIfNeeded(dateRight);
  return isWithinInterval(rightParsed, {
    start: leftParsed,
    end: addHours(leftParsed, 24),
  });
};

export const isWithinSameDate = (
  dateLeft: Date | string,
  dateRight: Date | string,
) => {
  const leftParsed = parseIfNeeded(dateLeft);
  const rightParsed = parseIfNeeded(dateRight);
  return isSameDay(leftParsed, rightParsed);
};

export function formatToShortSimpleDate(
  date: Date | string,
  language: Language,
) {
  return format(parseIfNeeded(date), 'do MMM', {
    locale: languageToLocale(language),
  });
}

export function parseISOFromCET(isoDate: string) {
  return toZonedTime(parseISO(isoDate), CET);
}

export function getStartOfTodayInCET() {
  return fromZonedTime(startOfDay(toZonedTime(new Date(), CET)), CET);
}

export function formatToWeekday(
  date: Date | string,
  language: Language,
  dateFormat?: string,
) {
  return format(parseIfNeeded(date), dateFormat ? dateFormat : 'EEEEEE', {
    locale: languageToLocale(language),
  });
}

/**
 * Localized full weekday name for a numbered day-of-week (0 = Sunday, ..., 6 = Saturday, per date-fns' `Day` convention)
 */
export function getWeekdayName(day: Day, language: Language) {
  return languageToLocale(language).localize.day(day, {width: 'wide'});
}

export function daysBetween(base: string | Date, target: string | Date) {
  return differenceInCalendarDays(
    toZonedTime(parseIfNeeded(target), CET),
    toZonedTime(parseIfNeeded(base), CET),
  );
}

export function isSameDay(base: string | Date, target: string | Date) {
  return isSameDayInternal(
    toZonedTime(parseIfNeeded(target), CET),
    toZonedTime(parseIfNeeded(base), CET),
  );
}

export function isSeveralDays(items: string[]) {
  if (!items.length) return false;
  const first = parseISO(items[0]);
  for (const item of items) {
    if (!isSameDay(first, parseISO(item))) {
      return false;
    }
  }
  return true;
}

export function dateWithReplacedTime(
  date: Date | string,
  time: string,
  options: {
    formatString?: string;
    ignoreTimeZone?: boolean;
  } = {},
) {
  const parsedDate = parseIfNeeded(date);
  if (!options.ignoreTimeZone) {
    const [hours, minutes] = time.split(':').map(Number);

    // Convert the parsed date to CET
    const cetDate = toZonedTime(parsedDate, CET);

    // Set the time in CET
    const updatedCETDate = set(cetDate, {
      hours,
      minutes,
      seconds: 0,
    });

    // Convert back to UTC
    return fromZonedTime(updatedCETDate, CET);
  }

  const parsedTime = parse(time, options.formatString || 'HH:mm', new Date());

  return set(parsedDate, {
    hours: getHours(parsedTime),
    minutes: getMinutes(parsedTime),
    seconds: getSeconds(parsedTime),
  });
}

export const addMinutes = (date: string | Date, minutes: number): Date =>
  fnsAddMinutes(parseIfNeeded(date), minutes);

const languageToLocale = (language: Language): Locale => {
  switch (language) {
    case Language.Norwegian:
      return nb;
    case Language.English:
      return en;
    case Language.Nynorsk:
      return nb;
  }
};

function getShortHumanizer(
  ms: number,
  language: Language,
  options?: humanizeDuration.Options,
) {
  const opts = {
    language: language === Language.English ? 'shortEn' : 'shortNo',
    languages: {
      shortNo: {
        y: () => 'år',
        mo: () => 'm',
        w: () => 'u',
        d: () => 'd',
        h: () => 't',
        m: () => 'min',
        s: () => 'sek',
        ms: () => 'ms',
      },
      shortEn: {
        y: () => 'y',
        mo: () => 'mo',
        w: () => 'w',
        d: () => 'd',
        h: () => 'h',
        m: () => 'min',
        s: () => 's',
        ms: () => 'ms',
      },
    },

    ...options,
  };

  return humanizer(ms, opts);
}

function getHumanizer(
  ms: number,
  language: Language,
  options?: humanizeDuration.Options,
) {
  const opts = {
    language: language === Language.English ? 'en' : 'no',
    languages: {
      no: {
        y: () => 'år',
        mo: () => 'måneder',
        w: () => 'uker',
        d: () => 'dager',
        h: () => 'timer',
        m: () => 'minutter',
        s: () => 'sekunder',
        ms: () => 'millisekunder',
      },
      en: {
        y: () => 'years',
        mo: () => 'months',
        w: () => 'weeks',
        d: () => 'days',
        h: () => 'hours',
        m: () => 'minutes',
        s: () => 'seconds',
        ms: () => 'milliseconds',
      },
    },

    ...options,
  };

  return humanizer(ms, opts);
}

/**
 * Validates that the input string is a valid ISO date and time string on the
 * format `YYYY-MM-DDTHH:mm:ss.sssZ` or `YYYY-MM-DDTHH:mm:ss.sss±hh:mm`
 *
 * @example
 * assert(isValidDateTimeString('2024-09-01T12:00:00.000Z') === true);
 * assert(isValidDateTimeString('2024-09-01T12:00:00.000+01:00') === true);
 * assert(isValidDateTimeString('2024-09-01T12:00:00.000-01:00') === true);
 * assert(isValidDateTimeString('2024') === false);
 * assert(isValidDateTimeString('2024-09-01') === false);
 */
export const isValidDateTimeString = (dateString: string) => {
  const parsedDate = parseJSONDate(dateString);
  return isValid(parsedDate);
};

/**
 * Recursively transforms iso date strings fields to Date fields.
 */
export const convertIsoStringFieldsToDate = (value: any): any => {
  if (!value) return value;
  if (Array.isArray(value)) {
    return value.map(convertIsoStringFieldsToDate);
  } else if (typeof value === 'object') {
    return Object.entries(value).reduce<any>((acc, [key, fieldValue]) => {
      acc[key] = convertIsoStringFieldsToDate(fieldValue);
      return acc;
    }, {});
  } else if (typeof value === 'string' && isValidDateTimeString(value)) {
    return parseJSONDate(value);
  }
  return value;
};

export const getTimeZoneOffsetInMinutes = (date: Date) => {
  const offsetMs = getTimezoneOffset(CET, date);
  return offsetMs / ONE_MINUTE_MS;
};
