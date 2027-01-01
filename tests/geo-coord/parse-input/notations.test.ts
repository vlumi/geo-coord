import { describe, expect, test } from "vitest";
import { GeoCoord, parseCoordinates, tryParseCoordinates } from "../../../src/index.js";

const tokyo = { latitude: 35.6812, longitude: 139.7671 };
const santiago = { latitude: -33.8688, longitude: -70.6483 };

describe("a full stop after a value", () => {
  test("ends the sentence, not the number", () => {
    expect(parseCoordinates("35.6812°N, 139.7671°E.")).toEqual(tokyo);
    expect(parseCoordinates("35.6812 139.7671.")).toEqual(tokyo);
    expect(parseCoordinates("It is at 35.6812, 139.7671.")).toEqual(tokyo);
    expect(parseCoordinates("33.8688° S., 70.6483° W.")).toEqual(santiago);
  });
  test("a number with two decimal points is still refused", () => {
    expect(tryParseCoordinates("35.68.1 139.77")).toBeNull();
    expect(tryParseCoordinates("192.168.1.1")).toBeNull();
    expect(tryParseCoordinates("10.0.0.1 8.8.8.8")).toBeNull();
  });
});

describe("both values in one run", () => {
  test("letters after the numbers", () => {
    expect(parseCoordinates("35.6812N139.7671E")).toEqual(tokyo);
    expect(parseCoordinates("33.8688s70.6483w")).toEqual(santiago);
  });
  test("letters before the numbers", () => {
    expect(parseCoordinates("N35.6812E139.7671")).toEqual(tokyo);
  });
  test("letters that do not pair up are refused", () => {
    expect(tryParseCoordinates("N35.6812E139.7671W")).toBeNull();
    expect(tryParseCoordinates("139.7671E35.6812N")).toBeNull();
  });
});

describe("hyphenated degrees, minutes and seconds", () => {
  test("with the letter after or before", () => {
    const expected = { latitude: 35.675, longitude: 139 + 46 / 60 };
    expect(parseCoordinates("35-40-30N 139-46-00E")).toEqual(expected);
    expect(parseCoordinates("N35-40-30 E139-46-00")).toEqual(expected);
    expect(parseCoordinates("35-40.5N 139-46E")).toEqual(expected);
  });
  test("without a letter a hyphen could be a sign, so it is refused", () => {
    expect(tryParseCoordinates("35-40-30 139-46-00")).toBeNull();
    expect(tryParseCoordinates("35.68-139.77")).toBeNull();
  });
});

describe("text around the coordinates", () => {
  test("a capital N, S, E or W inside a word is not a hemisphere", () => {
    const sydney = { latitude: -33.87, longitude: 151.21 };
    expect(parseCoordinates("Sydney -33.87 151.21")).toEqual(sydney);
    expect(parseCoordinates("sydney -33.87 151.21")).toEqual(sydney);
    expect(parseCoordinates("Sydney: 33.87 S, 151.21 E")).toEqual(sydney);
    expect(parseCoordinates("40.7128° N, 74.0060° W (New York)")).toEqual({ latitude: 40.7128, longitude: -74.006 });
  });
  test("a number in the text still counts as one", () => {
    expect(tryParseCoordinates("WGS84 35.68 139.77")).toBeNull();
    expect(tryParseCoordinates("Site 4: 35 40 139 46")).toBeNull();
  });
});

describe("exponents", () => {
  test("a positive exponent is not a coordinate", () => {
    expect(tryParseCoordinates("1e1 2e1")).toBeNull();
    expect(tryParseCoordinates("5E1 1E2")).toBeNull();
  });
  test("the negative exponent a tiny value is printed with parses back", () => {
    const tiny = new GeoCoord(1e-10, -1e-7);
    expect(parseCoordinates(tiny.toDDString())).toEqual(tiny.toDD());
    const back = parseCoordinates(tiny.toString());
    expect(back.latitude).toBeCloseTo(1e-10, 15);
    expect(back.longitude).toBeCloseTo(-1e-7, 15);
  });
});
