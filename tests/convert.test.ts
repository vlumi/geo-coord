import { describe, expect, test } from "vitest";
import {
  latitudeToDD,
  latitudeToDMS,
  longitudeToDD,
  longitudeToDMS,
} from "../src/convert.js";

describe("Convert", () => {
  describe("Values that are not coordinates", () => {
    test.each([
      [Number.NaN, 0, 0],
      [10, Number.NaN, 0],
      [10, 0, Number.NaN],
      [Number.POSITIVE_INFINITY, 0, 0],
    ])("%s° %s′ %s″ is refused", (degrees, minutes, seconds) => {
      expect(() => latitudeToDD(degrees, minutes, seconds, "N")).toThrow(
        /outside of range/,
      );
      expect(() => longitudeToDD(degrees, minutes, seconds, "E")).toThrow(
        /outside of range/,
      );
    });
    test("fractional degrees cannot carry minutes past the limit", () => {
      expect(() => latitudeToDD(89.9, 59, 59, "N")).toThrow(
        /Latitude exceeds 90 degrees/,
      );
      expect(() => longitudeToDD(179.5, 59, 0, "W")).toThrow(
        /Longitude exceeds 180 degrees/,
      );
    });
    test("fractional degrees below the limit are kept", () => {
      expect(latitudeToDD(89.5, 29, 59, "N")).toBeCloseTo(89.99972, 5);
      expect(latitudeToDD(89, 59, 59.999, "S")).toBeLessThan(0);
      expect(longitudeToDD(179.5, 30, 0, "E")).toBe(180);
    });
  });

  describe("Just below a degree or minute boundary", () => {
    test("12.9999999999 stays below 13°", () =>
      expect(latitudeToDMS(12.9999999999)).toEqual({
        degrees: 12,
        minutes: 59,
        seconds: 59.99999964,
        hemisphere: "N",
      }));
    test("-12.499999999999 stays below 12°30′", () =>
      expect(longitudeToDMS(-12.499999999999)).toEqual({
        degrees: 12,
        minutes: 29,
        seconds: 59.999999996,
        hemisphere: "W",
      }));
    test("a difference below the seconds precision carries to the next degree", () =>
      expect(latitudeToDMS(0.9999999999999)).toEqual({
        degrees: 1,
        minutes: 0,
        seconds: 0,
        hemisphere: "N",
      }));
    test.each([12.9999999999, -12.499999999999, 0.9999999999999, 89.9999999999])(
      "%s converts back",
      (value) => {
        for (const [toDMS, toDD] of [
          [latitudeToDMS, latitudeToDD],
          [longitudeToDMS, longitudeToDD],
        ] as const) {
          const { degrees, minutes, seconds, hemisphere } = toDMS(value);
          expect(toDD(degrees, minutes, seconds, hemisphere)).toBeCloseTo(
            value,
            12,
          );
        }
      },
    );
  });

  describe("Latitude to DD", () => {
    describe("Extremes", () => {
      test("0°0′0″N", () => expect(latitudeToDD(0, 0, 0, "N")).toBe(0));
      test("0°0′0″S", () => expect(latitudeToDD(0, 0, 0, "S")).toBe(-0));
      test("90°0′0″N", () => expect(latitudeToDD(90, 0, 0, "N")).toBe(90));
      test("90°0′0″S", () => expect(latitudeToDD(90, 0, 0, "S")).toBe(-90));
    });
    describe("Invalid", () => {
      test("0°0′0″X", () =>
        expect(() => latitudeToDD(91, 0, 0, "X")).toThrow());
    });
    describe("Excess", () => {
      test("91°0′0″N", () =>
        expect(() => latitudeToDD(91, 0, 0, "N")).toThrow());
      test("91°0′0″S", () =>
        expect(() => latitudeToDD(91, 0, 0, "S")).toThrow());
      test("0°60′0″N", () =>
        expect(() => latitudeToDD(0, 60, 0, "N")).toThrow());
      test("0°60′0″S", () =>
        expect(() => latitudeToDD(0, 60, 0, "S")).toThrow());
      test("0°0′60″N", () =>
        expect(() => latitudeToDD(0, 0, 60, "N")).toThrow());
      test("0°0′60″S", () =>
        expect(() => latitudeToDD(0, 0, 60, "S")).toThrow());
      test("90°0′0.1″N", () =>
        expect(() => latitudeToDD(90, 0, 0.1, "N")).toThrow());
      test("90°0′0.1″S", () =>
        expect(() => latitudeToDD(90, 0, 0.1, "S")).toThrow());
    });
    describe("Examples", () => {
      test("10°15′0″N", () => expect(latitudeToDD(10, 15, 0, "N")).toBe(10.25));
      test("50°30.6′0″N", () =>
        expect(latitudeToDD(50, 30.6, 0, "N")).toBe(50.51));
      test("50°30′36″S", () =>
        expect(latitudeToDD(50, 30.6, 0, "S")).toBe(-50.51));
      test("15.1234°0′0″ S", () =>
        expect(latitudeToDD(15.1234, 0, 0, "S")).toBe(-15.1234));
      test("60°10′15″ N", () =>
        expect(latitudeToDD(60, 10, 48, "N")).toBe(60.18));
      test("60°30′0″N", () => expect(latitudeToDD(60, 30, 0, "N")).toBe(60.5));
      test("20°15′36″S", () =>
        expect(latitudeToDD(20, 15, 36, "S")).toBe(-20.26));
    });
  });
  describe("Latitude to DMS", () => {
    describe("Extremes", () => {
      test("0°0′0″N", () =>
        expect(latitudeToDMS(0)).toEqual({
          degrees: 0,
          minutes: 0,
          seconds: 0,
          hemisphere: "N",
        }));
      test("0°0′0″S", () =>
        expect(latitudeToDMS(-0)).toEqual({
          degrees: 0,
          minutes: 0,
          seconds: 0,
          hemisphere: "S",
        }));
      test("90°0′0″N", () =>
        expect(latitudeToDMS(90)).toEqual({
          degrees: 90,
          minutes: 0,
          seconds: 0,
          hemisphere: "N",
        }));
      test("90°0′0″S", () =>
        expect(latitudeToDMS(-90)).toEqual({
          degrees: 90,
          minutes: 0,
          seconds: 0,
          hemisphere: "S",
        }));
    });
    describe("Excess", () => {
      test("91°0′0″N", () => expect(() => latitudeToDMS(91)).toThrow());
      test("91°0′0″S", () => expect(() => latitudeToDMS(-91)).toThrow());
    });
    describe("Examples", () => {
      test("10°15′0″N", () =>
        expect(latitudeToDMS(10.25)).toEqual({
          degrees: 10,
          minutes: 15,
          seconds: 0,
          hemisphere: "N",
        }));
      test("50°30.6′0″N", () =>
        expect(latitudeToDMS(50.51)).toEqual({
          degrees: 50,
          minutes: 30,
          seconds: 36,
          hemisphere: "N",
        }));
      test("50°30′36″S", () =>
        expect(latitudeToDMS(-50.51)).toEqual({
          degrees: 50,
          minutes: 30,
          seconds: 36,
          hemisphere: "S",
        }));
      test("15.1234°0′0″S", () =>
        expect(latitudeToDMS(-15.1234)).toEqual({
          degrees: 15,
          minutes: 7,
          seconds: 24.24,
          hemisphere: "S",
        }));
      test("60°10′48″N", () =>
        expect(latitudeToDMS(60.18)).toEqual({
          degrees: 60,
          minutes: 10,
          seconds: 48,
          hemisphere: "N",
        }));
      test("60°30′0″N", () =>
        expect(latitudeToDMS(60.5)).toEqual({
          degrees: 60,
          minutes: 30,
          seconds: 0,
          hemisphere: "N",
        }));
      test("20°15′36″S", () =>
        expect(latitudeToDMS(-20.26)).toEqual({
          degrees: 20,
          minutes: 15,
          seconds: 36,
          hemisphere: "S",
        }));
    });
  });
  describe("Longitude to DD", () => {
    describe("Extremes", () => {
      test("0°0′0″E", () => expect(longitudeToDD(0, 0, 0, "E")).toBe(0));
      test("0°0′0″W", () => expect(longitudeToDD(0, 0, 0, "W")).toBe(-0));
      test("180°0′0″E", () => expect(longitudeToDD(180, 0, 0, "E")).toBe(180));
      test("180°0′0″W", () =>
        expect(longitudeToDD(180, 0, 0, "W")).toBe(-180));
    });
    describe("Invalid", () => {
      test("0°0′0″X", () =>
        expect(() => longitudeToDD(91, 0, 0, "X")).toThrow());
    });
    describe("Excess", () => {
      test("181°0′0″E", () =>
        expect(() => longitudeToDD(181, 0, 0, "E")).toThrow());
      test("181°0′0″W", () =>
        expect(() => longitudeToDD(181, 0, 0, "W")).toThrow());
      test("0°60′0″E", () =>
        expect(() => longitudeToDD(0, 60, 0, "E")).toThrow());
      test("0°60′0″W", () =>
        expect(() => longitudeToDD(0, 60, 0, "W")).toThrow());
      test("0°0′60″E", () =>
        expect(() => longitudeToDD(0, 0, 60, "E")).toThrow());
      test("0°0′60″W", () =>
        expect(() => longitudeToDD(0, 0, 60, "W")).toThrow());
      test("180°0′0.1″E", () =>
        expect(() => longitudeToDD(180, 0, 0.1, "E")).toThrow());
      test("180°0′0.1″W", () =>
        expect(() => longitudeToDD(180, 0, 0.1, "W")).toThrow());
    });
    describe("Examples", () => {
      test("60°10′48″E", () =>
        expect(longitudeToDD(60, 10, 48, "E")).toBe(60.18));
      test("50°30.6′0″E", () =>
        expect(longitudeToDD(50, 30.6, 0, "E")).toBe(50.51));
      test("50°30′36″W", () =>
        expect(longitudeToDD(50, 30.6, 0, "W")).toBe(-50.51));
      test("15.1234°0′0″W", () =>
        expect(longitudeToDD(15.1234, 0, 0, "W")).toBe(-15.1234));
      test("24°56′15″E", () =>
        expect(longitudeToDD(24, 56, 15, "E")).toBe(24.9375));
    });
  });
  describe("Longitude to DMS", () => {
    describe("Extremes", () => {
      test("0°0′0″E", () =>
        expect(longitudeToDMS(0)).toEqual({
          degrees: 0,
          minutes: 0,
          seconds: 0,
          hemisphere: "E",
        }));
      test("0°0′0″W", () =>
        expect(longitudeToDMS(-0)).toEqual({
          degrees: 0,
          minutes: 0,
          seconds: 0,
          hemisphere: "W",
        }));
      test("180°0′0″E", () =>
        expect(longitudeToDMS(180)).toEqual({
          degrees: 180,
          minutes: 0,
          seconds: 0,
          hemisphere: "E",
        }));
      test("180°0′0″W", () =>
        expect(longitudeToDMS(-180)).toEqual({
          degrees: 180,
          minutes: 0,
          seconds: 0,
          hemisphere: "W",
        }));
    });
    describe("Excess", () => {
      test("181°0′0″E", () => expect(() => longitudeToDMS(181)).toThrow());
      test("181°0′0″W", () => expect(() => longitudeToDMS(-181)).toThrow());
    });
    describe("Examples", () => {
      test("60°10′48″E", () =>
        expect(longitudeToDMS(60.18)).toEqual({
          degrees: 60,
          minutes: 10,
          seconds: 48,
          hemisphere: "E",
        }));
      test("50°30.6′0″E", () =>
        expect(longitudeToDMS(50.51)).toEqual({
          degrees: 50,
          minutes: 30,
          seconds: 36,
          hemisphere: "E",
        }));
      test("50°30′36″W", () =>
        expect(longitudeToDMS(-50.51)).toEqual({
          degrees: 50,
          minutes: 30,
          seconds: 36,
          hemisphere: "W",
        }));
      test("15.1234°0′0″W", () =>
        expect(longitudeToDMS(-15.1234)).toEqual({
          degrees: 15,
          minutes: 7,
          seconds: 24.24,
          hemisphere: "W",
        }));
      test("24°56′15″E", () =>
        expect(longitudeToDMS(24.9375)).toEqual({
          degrees: 24,
          minutes: 56,
          seconds: 15,
          hemisphere: "E",
        }));
    });
  });
});

describe("Convert: error messages name the right thing", () => {
  test("latitude seconds", () =>
    expect(() => latitudeToDD(0, 0, 60, "N")).toThrow(/seconds outside of range: 60/));
  test("latitude out of range in DMS conversion", () =>
    expect(() => latitudeToDMS(91)).toThrow(/Invalid latitude: 91/));
  test("seconds never come out as -0", () => {
    expect(Object.is(longitudeToDMS(4 + 19 / 60).seconds, -0)).toBe(false);
    expect(Object.is(latitudeToDMS(52 + 5 / 60).seconds, -0)).toBe(false);
  });
  test("NaN is rejected by the DMS conversions", () => {
    expect(() => latitudeToDMS(Number.NaN)).toThrow(/Invalid latitude/);
    expect(() => longitudeToDMS(Number.NaN)).toThrow(/Invalid longitude/);
  });
});
