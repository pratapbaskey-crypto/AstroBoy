# AstroBoy

An original Vedic astrology (Jyotish) app for web, Android and iOS.

## App (`apps/app`)

Expo (React Native) app for web, Android and iOS, with Expo Router. Its API routes (`src/app/api`) run the engine on the server, so the ephemeris file never ships inside the app.

- **New kundli**: name, date, 24-hour time, and birth place with search, or coordinates and time zone entered by hand.
- **Charts**: North or South Indian style, Rasi (D1) beside any divisional chart from D2 to D60.
- **Planets**: sign, degree, nakshatra, pada, nakshatra lord, house, retrograde and combust.
- **Dasha**: Vimshottari mahadasha, antardasha and pratyantar, with the running period highlighted.
- **Panchang** at birth, with sunrise and ayanamsa.

```sh
npm install
./scripts/fetch-ephemeris.sh
cd apps/app
EPHEMERIS_PATH=../../data/de440s.bsp npx expo start --web
```

The place list (about 7,300 cities worldwide) comes from the `city-timezones` package. It will be replaced with the larger GeoNames list.

## Calculation engine (`packages/engine`)

Pure TypeScript, no native code, runs in Node, browsers and React Native.

- **Planet positions** from NASA JPL DE ephemeris files (SPK, type 2), read by our own code. Geocentric apparent positions with light time, aberration, IAU 2006 precession and IAU 2000B nutation.
- **Sidereal zodiac** with the Lahiri (Chitrapaksha) ayanamsa.
- **Lagna**, whole-sign houses, nakshatra and pada, retrograde and combust flags.
- **Mean or true Rahu and Ketu.**
- **16 divisional charts** (D1 to D60) by Parashari rules.
- **Vimshottari dasha** to three levels.
- **Panchang**: tithi, nakshatra, yoga, karana, and vara counted from local sunrise.
- **Time zones** from the IANA database, including India's 1942–45 war time.

```ts
import { readFileSync } from "node:fs";
import { Ephemeris, computeChart, localToJulianDayUT } from "@astroboy/engine";

const eph = Ephemeris.fromBuffer(readFileSync("data/de440s.bsp").buffer);
const { jdUT, utcOffsetMinutes } = localToJulianDayUT({ year: 1990, month: 5, day: 4, hour: 6, minute: 30 }, "Asia/Kolkata");
const chart = computeChart(eph, { jdUT, latitude: 25.59, longitude: 85.14, utcOffsetMinutes });
```

### Accuracy checks

`npm test` compares the engine against two independent programs:

| Check | Reference | Result |
| --- | --- | --- |
| Apparent positions of Sun to Pluto, 30 dates 1900–2050 | Skyfield on DE421 | all under 1" |
| Sidereal (Lahiri) planets, 11 births 1920–2026 | Swiss Ephemeris (Moshier) | worst 2.2" |
| Lagna, same births | Swiss Ephemeris | worst 0.13" |
| Sidereal time | Skyfield | under 0.01 s |

Reference programs are used only to generate the test fixtures in `test/fixtures` (scripts in `scripts/`). None of their code ships in the app.

### Running the tests

```sh
npm install
./scripts/fetch-ephemeris.sh           # downloads data/de440s.bsp from NASA JPL
DE_FILE=data/de440s.bsp npm test
```

Without `DE_FILE`, the ephemeris comparisons are skipped and only the rule tests run.
