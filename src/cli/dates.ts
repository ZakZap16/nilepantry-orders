const FORMAT_A = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

const FORMAT_B = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function normalizeDate(
	yearText: string,
	monthText: string,
	dayText: string,
	hourText: string,
	minuteText: string,
): string | null {
	const year = Number(yearText);
	const month = Number(monthText);
	const day = Number(dayText);
	const hour = Number(hourText);
	const minute = Number(minuteText);

	if (month < 1 || month > 12) {
		return null;
	}

	if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
		return null;
	}

	const maxDay =
		month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1];

	if (day < 1 || day > maxDay) {
		return null;
	}

	return `${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}`;
}

function isInRange(text: string, min: number, max: number): boolean {
	const value = Number(text);
	return Number.isInteger(value) && value >= min && value <= max;
}

function isLeapYear(year: number): boolean {
	return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function parseOrderDate(value: string): string | null {
	const formatA = FORMAT_A.exec(value);

	if (formatA !== null) {
		const year = formatA[1];
		const month = formatA[2];
		const day = formatA[3];
		const hour = formatA[4];
		const minute = formatA[5];
		const second = formatA[6];

		if (second !== undefined && !isInRange(second, 0, 59)) {
			return null;
		}

		return normalizeDate(year, month, day, hour, minute);
	}

	const formatB = FORMAT_B.exec(value);

	if (formatB !== null) {
		const day = formatB[1];
		const month = formatB[2];
		const year = formatB[3];
		const hour = formatB[4];
		const minute = formatB[5];

		return normalizeDate(year, month, day, hour, minute);
	}

	return null;
}
