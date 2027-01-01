import type { DMS, LatitudeHemisphere, LongitudeHemisphere } from "./types.js";

const LATITUDE_HEMISPHERES: readonly string[] = ["N", "S"];
const LONGITUDE_HEMISPHERES: readonly string[] = ["E", "W"];

export const latitudeToDD = (
  degrees: number,
  minutes: number,
  seconds: number,
  hemisphere: string,
): number => {
  if (!LATITUDE_HEMISPHERES.includes(hemisphere)) {
    throw new Error(`Invalid latitude hemisphere value: ${hemisphere}`);
  }
  if (!(degrees >= 0 && degrees <= 90)) {
    throw new Error(`Latitude degrees outside of range: ${degrees}`);
  }
  if (!(minutes >= 0 && minutes < 60)) {
    throw new Error(`Latitude minutes outside of range: ${minutes}`);
  }
  if (!(seconds >= 0 && seconds < 60)) {
    throw new Error(`Latitude seconds outside of range: ${seconds}`);
  }
  if (degrees + minutes / 60 + seconds / 3600 > 90) {
    throw new Error(
      `Latitude exceeds 90 degrees: ${degrees}° ${minutes}′ ${seconds}″ ${hemisphere}`,
    );
  }
  return convertToDD(degrees, minutes, seconds, hemisphere === "S");
};

export const latitudeToDMS = (dd: number): DMS<LatitudeHemisphere> => {
  if (!(dd >= -90 && dd <= 90)) {
    throw new Error(`Invalid latitude: ${dd}`);
  }
  const sign = Math.sign(dd);
  const { degrees, minutes, seconds } = toDMSParts(dd);
  const hemisphere: LatitudeHemisphere =
    Object.is(sign, 0) || sign > 0 ? "N" : "S";
  return { degrees, minutes, seconds, hemisphere };
};

export const longitudeToDD = (
  degrees: number,
  minutes: number,
  seconds: number,
  hemisphere: string,
): number => {
  if (!LONGITUDE_HEMISPHERES.includes(hemisphere)) {
    throw new Error(`Invalid longitude hemisphere value: ${hemisphere}`);
  }
  if (!(degrees >= 0 && degrees <= 180)) {
    throw new Error(`Longitude degrees outside of range: ${degrees}`);
  }
  if (!(minutes >= 0 && minutes < 60)) {
    throw new Error(`Longitude minutes outside of range: ${minutes}`);
  }
  if (!(seconds >= 0 && seconds < 60)) {
    throw new Error(`Longitude seconds outside of range: ${seconds}`);
  }
  if (degrees + minutes / 60 + seconds / 3600 > 180) {
    throw new Error(
      `Longitude exceeds 180 degrees: ${degrees}° ${minutes}′ ${seconds}″ ${hemisphere}`,
    );
  }
  return convertToDD(degrees, minutes, seconds, hemisphere === "W");
};

export const longitudeToDMS = (dd: number): DMS<LongitudeHemisphere> => {
  if (!(dd >= -180 && dd <= 180)) {
    throw new Error(`Invalid longitude: ${dd}`);
  }
  const sign = Math.sign(dd);
  const { degrees, minutes, seconds } = toDMSParts(dd);
  const hemisphere: LongitudeHemisphere =
    Object.is(sign, 0) || sign > 0 ? "E" : "W";
  return { degrees, minutes, seconds, hemisphere };
};

// Round once in billionths of an arcsecond so carries propagate across units.
const toDMSParts = (dd: number) => {
  const scale = 10 ** 9;
  const total = Math.round(Math.abs(dd) * 3600 * scale);
  const wholeMinutes = Math.floor(total / (60 * scale));
  return {
    degrees: Math.floor(wholeMinutes / 60),
    minutes: wholeMinutes % 60,
    seconds: (total % (60 * scale)) / scale,
  };
};

const convertToDD = (
  degrees: number,
  minutes: number,
  seconds: number,
  negative: boolean,
): number => {
  return (negative ? -1 : 1) * (degrees + minutes / 60 + seconds / 3600);
};
