import parseValues from "./parse-values.js";
import type { CoordSink } from "../../types.js";

const splitter = /[^-\dNSEW.]+/;
/** A hemisphere letter glued to its number, either side: "N35.68", "139.77E". */
const glued = /^(?:([NSEW])(-?\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?)([NSEW]))$/;

const NUMBER = String.raw`\d+(?:\.\d+)?`;
/** Both values in one token, each letter on the same side of its number: "35.68N139.77E", "N35.68E139.77". */
const compact = new RegExp(`^(?:(${NUMBER})([NS])(${NUMBER})([EW])|([NS])(${NUMBER})([EW])(${NUMBER}))$`);
/** Degrees, minutes and optional seconds joined by hyphens, which only a hemisphere letter tells from signs: "35-40-52N". */
const hyphenated = new RegExp(`^([NSEW])?(\\d+)-(${NUMBER})(?:-(${NUMBER}))?([NSEW])?$`);
/** A decimal number, or one with the negative exponent JavaScript prints a tiny value with ("3.6E-7"). */
const numeric = /^-?(?:\d+\.?\d*|\.\d+)(?:E-\d+)?$/;

const toValue = (token: string): number | string => (numeric.test(token) ? Number(token) : token);

const numbers = (...parts: (string | undefined)[]): number[] =>
  parts.filter((part) => part !== undefined).map(Number);

const toValues = (token: string): (number | string)[] => {
  let m = glued.exec(token);
  // Keep the letter on the side it was written: "N35" leads, "35N" trails.
  if (m) return m[1] !== undefined ? [m[1], Number(m[2])] : [Number(m[3]), m[4] as string];
  m = compact.exec(token);
  if (m) {
    return m[1] !== undefined
      ? [Number(m[1]), m[2] as string, Number(m[3]), m[4] as string]
      : [m[5] as string, Number(m[6]), m[7] as string, Number(m[8])];
  }
  m = hyphenated.exec(token);
  if (m && (m[1] === undefined) !== (m[5] === undefined)) {
    const parts = numbers(m[2], m[3], m[4]);
    return m[1] !== undefined ? [m[1], ...parts] : [...parts, m[5] as string];
  }
  return [toValue(token)];
};

/** RFC 5870 geo URI: `geo:lat,lon[,altitude][;params]`. Only the two coordinates matter here. */
const geoURI = /^geo:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*(?:;.*)?$/i;

/** The English hemisphere words; other languages come from the caller via `createParser`. */
const ENGLISH_WORDS: Readonly<Record<string, string>> = { north: "N", south: "S", east: "E", west: "W" };

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A lone hemisphere letter in either case, not part of a longer word: "n35.68", "33.87 s". */
const loneLetter = /(?<![\p{L}])[nsew](?![\p{L}])/giu;

/**
 * A dash standing for a minus sign, as typeset text writes it: directly before a number, and not after a
 * number or a letter, where a dash separates instead ("35–40", "35°N–139°E").
 */
const typographicMinus = /(?<![\p{L}\d.])[\u2010-\u2015\u2212\uFE63\uFF0D](?=\.?\d)/gu;

/**
 * Hemisphere marks as people actually type them — lowercase letters, the
 * English words, and any words the caller supplies — become the capital
 * letters the tokenizer reads. Without this a lowercase "s" was a separator
 * and the sign silently flipped.
 */
export const normalizeHemispheres = (
  input: string,
  words: Readonly<Record<string, string>> = {},
): string => {
  const table: Record<string, string> = {};
  for (const [word, letter] of Object.entries({ ...ENGLISH_WORDS, ...words })) {
    table[word.toLowerCase()] = letter.toUpperCase();
  }
  const keys = Object.keys(table).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(?<![\\p{L}])(${keys.map(escape).join("|")})(?![\\p{L}])`, "giu");
  return input
    .replace(pattern, (word) => table[word.toLowerCase()] ?? word)
    .replace(loneLetter, (letter) => letter.toUpperCase());
};

export default (that: CoordSink, input: string, words?: Readonly<Record<string, string>>): void => {
  const uri = geoURI.exec(input.trim());
  if (uri) {
    parseValues(that, Number(uri[1]), Number(uri[2]));
    return;
  }
  const splitInput: (number | string)[] = normalizeHemispheres(input.replace(typographicMinus, "-"), words)
    // What is still a word is text around the coordinates, whatever letters it is spelled with.
    .replace(/\p{L}{2,}/gu, " ")
    .split(splitter)
    // A full stop after a value ends a sentence, not the number.
    .map((token) => token.replace(/\.+$/, ""))
    .filter((value) => value !== "")
    .flatMap(toValues);
  // Errors name the text as typed, not the tokens it fell apart into — which
  // for "Tokyo" is nothing at all.
  if (splitInput.length === 0) {
    throw new Error(`Invalid arguments: no coordinates in ${JSON.stringify(input)}`);
  }
  try {
    parseValues(that, ...splitInput);
  } catch (e) {
    const detail = e instanceof Error ? e.message.replace(/^Invalid arguments: /, "") : String(e);
    throw new Error(`Invalid arguments: ${JSON.stringify(input)} (${detail})`, { cause: e });
  }
};
