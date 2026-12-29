const MONTHS_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export type TimeTogether = {
  years: number;
  months: number;
  days: number;
  totalDays: number;
};

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateMetDate(value: string): string | null {
  if (!isValidDateString(value)) {
    return "Indica una fecha válida en que se conocieron.";
  }
  const [year, month, day] = value.split("-").map(Number);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (Date.UTC(year, month - 1, day) > today) {
    return "La fecha en que se conocieron no puede estar en el futuro.";
  }
  return null;
}

export function formatMetDateEs(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return `${day} de ${MONTHS_ES[month - 1]} de ${year}`;
}

function addMonthsClamped(
  year: number,
  month: number,
  day: number,
  monthsToAdd: number
): number {
  const totalMonths = year * 12 + (month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();
  return Date.UTC(
    targetYear,
    targetMonth,
    Math.min(day, lastDay)
  );
}

export function calculateTimeTogether(
  metDate: string,
  now: Date = new Date()
): TimeTogether {
  if (!isValidDateString(metDate)) {
    return { years: 0, months: 0, days: 0, totalDays: 0 };
  }

  const [year, month, day] = metDate.split("-").map(Number);
  const start = Date.UTC(year, month - 1, day);
  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  if (today <= start) {
    return { years: 0, months: 0, days: 0, totalDays: 0 };
  }

  let totalMonths =
    (now.getFullYear() - year) * 12 + (now.getMonth() - (month - 1));
  let anchor = addMonthsClamped(year, month, day, totalMonths);

  while (anchor > today && totalMonths > 0) {
    totalMonths -= 1;
    anchor = addMonthsClamped(year, month, day, totalMonths);
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const days = Math.round((today - anchor) / 86_400_000);

  return {
    years,
    months,
    days,
    totalDays: Math.round((today - start) / 86_400_000),
  };
}

export function validateBirthDate(value: string): string | null {
  if (!isValidDateString(value)) {
    return "Indica una fecha válida.";
  }
  const [year, month, day] = value.split("-").map(Number);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (Date.UTC(year, month - 1, day) > today) {
    return "El cumpleaños no puede estar en el futuro.";
  }
  return null;
}

export type ReminderPerson = {
  id: number;
  name: string;
  birthDate: string | null;
};

export type ImportantDateKind = "anniversary" | "monthiversary" | "birthday";

export type ImportantDateReminder = {
  id: string;
  kind: ImportantDateKind;
  title: string;
  detail: string;
  dateLabel: string;
  daysUntil: number;
};

type ResolvedOccurrence = {
  time: number;
  year: number;
  month: number;
  day: number;
};

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function annualOccurrence(
  year: number,
  month: number,
  day: number
): ResolvedOccurrence {
  const clampedDay = Math.min(day, daysInMonth(year, month - 1));
  return {
    time: Date.UTC(year, month - 1, clampedDay),
    year,
    month,
    day: clampedDay,
  };
}

function nextAnnualOccurrence(
  month: number,
  day: number,
  today: number,
  todayYear: number
): ResolvedOccurrence {
  let occurrence = annualOccurrence(todayYear, month, day);
  if (occurrence.time < today) {
    occurrence = annualOccurrence(todayYear + 1, month, day);
  }
  return occurrence;
}

function formatOccurrenceDate(
  occurrence: ResolvedOccurrence,
  todayYear: number
): string {
  const base = `${occurrence.day} de ${MONTHS_ES[occurrence.month - 1]}`;
  return occurrence.year === todayYear ? base : `${base} de ${occurrence.year}`;
}

function daysBetween(fromTime: number, toTime: number): number {
  return Math.round((toTime - fromTime) / 86_400_000);
}

function parseDateParts(value: string): [number, number, number] | null {
  if (!isValidDateString(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  return [year, month, day];
}

export function getImportantDates(
  input: { metDate: string | null; people: ReminderPerson[] },
  now: Date = new Date()
): ImportantDateReminder[] {
  const todayYear = now.getFullYear();
  const today = Date.UTC(todayYear, now.getMonth(), now.getDate());
  const reminders: ImportantDateReminder[] = [];
  const priority: Record<ImportantDateKind, number> = {
    anniversary: 0,
    monthiversary: 1,
    birthday: 2,
  };

  const metParts = input.metDate ? parseDateParts(input.metDate) : null;
  if (metParts) {
    const [startYear, startMonth, startDay] = metParts;
    const startTime = Date.UTC(startYear, startMonth - 1, startDay);

    if (startTime <= today) {
      const anniversary = nextAnnualOccurrence(
        startMonth,
        startDay,
        today,
        todayYear
      );
      const years = anniversary.year - startYear;
      reminders.push({
        id: "anniversary",
        kind: "anniversary",
        title: "Nuestro aniversario",
        detail:
          years === 0
            ? "Hoy empieza nuestra historia"
            : `${years} ${years === 1 ? "año" : "años"} juntos`,
        dateLabel: formatOccurrenceDate(anniversary, todayYear),
        daysUntil: daysBetween(today, anniversary.time),
      });

      let monthCount =
        (todayYear - startYear) * 12 + (now.getMonth() - (startMonth - 1));
      if (monthCount < 1) monthCount = 1;
      let monthiversaryTime = addMonthsClamped(
        startYear,
        startMonth,
        startDay,
        monthCount
      );
      while (monthiversaryTime < today) {
        monthCount += 1;
        monthiversaryTime = addMonthsClamped(
          startYear,
          startMonth,
          startDay,
          monthCount
        );
      }
      const monthiversaryDate = new Date(monthiversaryTime);
      const monthiversary: ResolvedOccurrence = {
        time: monthiversaryTime,
        year: monthiversaryDate.getUTCFullYear(),
        month: monthiversaryDate.getUTCMonth() + 1,
        day: monthiversaryDate.getUTCDate(),
      };
      reminders.push({
        id: "monthiversary",
        kind: "monthiversary",
        title: "Nuestro cumplemes",
        detail: `${monthCount} ${monthCount === 1 ? "mes" : "meses"} juntos`,
        dateLabel: formatOccurrenceDate(monthiversary, todayYear),
        daysUntil: daysBetween(today, monthiversary.time),
      });
    }
  }

  for (const person of input.people) {
    const parts = person.birthDate ? parseDateParts(person.birthDate) : null;
    if (!parts) continue;
    const [birthYear, birthMonth, birthDay] = parts;
    const birthTime = Date.UTC(birthYear, birthMonth - 1, birthDay);
    if (birthTime > today) continue;

    const birthday = nextAnnualOccurrence(
      birthMonth,
      birthDay,
      today,
      todayYear
    );
    const age = birthday.year - birthYear;
    reminders.push({
      id: `birthday-${person.id}`,
      kind: "birthday",
      title: `Cumpleaños de ${person.name}`,
      detail: `Cumple ${age} ${age === 1 ? "año" : "años"}`,
      dateLabel: formatOccurrenceDate(birthday, todayYear),
      daysUntil: daysBetween(today, birthday.time),
    });
  }

  return reminders.sort(
    (a, b) =>
      a.daysUntil - b.daysUntil ||
      priority[a.kind] - priority[b.kind] ||
      a.title.localeCompare(b.title, "es")
  );
}
