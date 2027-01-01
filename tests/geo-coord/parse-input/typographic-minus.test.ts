import { describe, expect, test } from "vitest";
import { formatCoordinates, parseCoordinates, tryParseCoordinates } from "../../../src/index.js";

const sydney = { latitude: -33.8688, longitude: 151.2093 };
const santiago = { latitude: -33.8688, longitude: -70.6483 };
const tokyo = { latitude: 35.6812, longitude: 139.7671 };

describe("typographic minus signs (#49)", () => {
  test("U+2212 before a number is a minus", () => {
    expect(parseCoordinates("\u221233.8688 151.2093")).toEqual(sydney);
    expect(parseCoordinates("\u221233.8688, \u221270.6483")).toEqual(santiago);
    expect(parseCoordinates("\u221233.8688\u00B0 \u221270.6483\u00B0")).toEqual(santiago);
  });
  test.each(["\u2010", "\u2011", "\u2012", "\u2013", "\u2014", "\u2015", "\uFE63", "\uFF0D"])(
    "%s before a number is a minus",
    (dash) => expect(parseCoordinates(`${dash}33.8688, 151.2093`)).toEqual(sydney),
  );
  test("in signed degrees, minutes and seconds", () => {
    const parsed = parseCoordinates("\u221233\u00B052\u20327.68\u2033 151\u00B012\u203233.48\u2033");
    expect(parsed.latitude).toBeCloseTo(sydney.latitude, 9);
    expect(parsed.longitude).toBeCloseTo(sydney.longitude, 9);
  });
  test("before a number that starts with its decimal point", () => {
    expect(parseCoordinates("\u2212.5 .25")).toEqual({ latitude: -0.5, longitude: 0.25 });
  });
  test("a dash between two values still separates them", () => {
    expect(parseCoordinates("35.6812\u00B0N\u2013139.7671\u00B0E")).toEqual(tokyo);
    expect(parseCoordinates("35.6812 \u2013 139.7671")).toEqual(tokyo);
    expect(parseCoordinates("35.6812 N \u2014 139.7671 E")).toEqual(tokyo);
    expect(parseCoordinates("35\u201340\u201352.32 N 139\u201346\u20131.56 E").latitude).toBeCloseTo(35.6812, 9);
  });
  test("signed output written with a real minus sign parses back", () => {
    const text = formatCoordinates(santiago, { hemisphere: "sign" }).replaceAll("-", "\u2212");
    expect(tryParseCoordinates(text)).toEqual(santiago);
  });
});
