import { latitudeToDD, longitudeToDD } from "../../convert.js";
import { isValidLatitude, isValidLongitude } from "../../coordinates.js";
import type { CoordSink } from "../../types.js";

type ToDD = (
  degrees: number,
  minutes: number,
  seconds: number,
  hemisphere: string,
) => number;

const parsePart = (input: Record<string, unknown>, toDD: ToDD): number => {
  const degrees = input.degrees ?? 0;
  const minutes = input.minutes ?? 0;
  const seconds = input.seconds ?? 0;
  const hemisphere = input.hemisphere ?? "";
  if (
    typeof degrees !== "number" ||
    typeof minutes !== "number" ||
    typeof seconds !== "number" ||
    typeof hemisphere !== "string"
  ) {
    throw new Error(
      `Invalid arguments: ${String([degrees, minutes, seconds, hemisphere])}`,
    );
  }
  return toDD(degrees, minutes, seconds, hemisphere);
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

export default (that: CoordSink, input: unknown): void => {
  if (!isObject(input) || !("latitude" in input) || !("longitude" in input)) {
    throw new Error(`Invalid arguments: ${String(input)}`);
  }
  const { latitude, longitude } = input;
  if (isObject(latitude) && isObject(longitude)) {
    that.latitude = parsePart(latitude, latitudeToDD);
    that.longitude = parsePart(longitude, longitudeToDD);
    return;
  }
  if (typeof latitude === "number" && typeof longitude === "number") {
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      throw new Error(`Invalid arguments: ${String([latitude, longitude])}`);
    }
    that.latitude = latitude;
    that.longitude = longitude;
    return;
  }
  throw new Error(`Invalid arguments: ${String(input)}`);
};
