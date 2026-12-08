import { norm360 } from "./math.js";

/** Divisional charts supported, by division number. */
export const VARGAS = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60] as const;
export type Varga = (typeof VARGAS)[number];

export const VARGA_NAMES: Record<Varga, string> = {
  1: "Rasi", 2: "Hora", 3: "Drekkana", 4: "Chaturthamsa", 7: "Saptamsa", 9: "Navamsa",
  10: "Dasamsa", 12: "Dwadasamsa", 16: "Shodasamsa", 20: "Vimsamsa", 24: "Chaturvimsamsa",
  27: "Saptavimsamsa", 30: "Trimsamsa", 40: "Khavedamsa", 45: "Akshavedamsa", 60: "Shashtiamsa",
};

const isOdd = (sign: number) => sign % 2 === 0; // Aries (0) is an odd sign
const modality = (sign: number) => sign % 3; // 0 movable, 1 fixed, 2 dual
const element = (sign: number) => sign % 4; // 0 fire, 1 earth, 2 air, 3 water

/**
 * Sign (0 = Aries) a sidereal longitude falls in for the given divisional
 * chart, using the Parashari rules from Brihat Parashara Hora Shastra.
 */
export function vargaSign(longitude: number, d: Varga): number {
  const lon = norm360(longitude);
  const sign = Math.floor(lon / 30);
  const deg = lon - sign * 30;
  const part = Math.floor(deg / (30 / d));
  const from = (start: number) => (start + part) % 12;
  switch (d) {
    case 1: return sign;
    case 2: // Sun's hora = Leo, Moon's hora = Cancer
      return isOdd(sign) ? (part === 0 ? 4 : 3) : (part === 0 ? 3 : 4);
    case 3: return (sign + part * 4) % 12;
    case 4: return (sign + part * 3) % 12;
    case 7: return from(isOdd(sign) ? sign : sign + 6);
    case 9: return from([0, 9, 6, 3][element(sign)]!);
    case 10: return from(isOdd(sign) ? sign : sign + 8);
    case 12: return from(sign);
    case 16: return from([0, 4, 8][modality(sign)]!);
    case 20: return from([0, 8, 4][modality(sign)]!);
    case 24: return from(isOdd(sign) ? 4 : 3);
    case 27: return from([0, 3, 6, 9][element(sign)]!);
    case 30: {
      // Unequal parts ruled by Mars, Saturn, Jupiter, Mercury, Venus.
      if (isOdd(sign)) return deg < 5 ? 0 : deg < 10 ? 10 : deg < 18 ? 8 : deg < 25 ? 2 : 6;
      return deg < 5 ? 1 : deg < 12 ? 5 : deg < 20 ? 11 : deg < 25 ? 9 : 7;
    }
    case 40: return from(isOdd(sign) ? 0 : 6);
    case 45: return from([0, 4, 8][modality(sign)]!);
    case 60: return from(sign);
  }
}
