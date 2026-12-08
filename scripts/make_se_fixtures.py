"""Reference sidereal charts from the Swiss Ephemeris (pyswisseph, built-in
Moshier theory), used ONLY to cross-check our independent engine in tests.
No Swiss Ephemeris code ships in the app. Usage:
    python scripts/make_se_fixtures.py out.json
"""
import json, sys
import swisseph as swe

swe.set_sid_mode(swe.SIDM_LAHIRI)
FLAGS = swe.FLG_MOSEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED
births = [
    ("New Delhi", 1947, 8, 15, 0, 0, 330, 28.6139, 77.2090),
    ("Mumbai", 1969, 7, 20, 20, 17, 330, 19.0760, 72.8777),
    ("Kolkata", 1943, 3, 10, 6, 45, 390, 22.5726, 88.3639),   # war time, IST+1
    ("Chennai", 1985, 12, 31, 23, 59, 330, 13.0827, 80.2707),
    ("Bengaluru", 2001, 2, 28, 4, 10, 330, 12.9716, 77.5946),
    ("Varanasi", 1920, 11, 5, 14, 30, 330, 25.3176, 82.9739),
    ("London", 1990, 6, 21, 12, 0, 60, 51.5072, -0.1276),
    ("New York", 2010, 1, 1, 0, 30, -300, 40.7128, -74.0060),
    ("Oslo", 1975, 12, 21, 9, 0, 60, 59.9139, 10.7522),
    ("Sydney", 2024, 4, 8, 18, 5, 600, -33.8688, 151.2093),
    ("Patna", 2026, 12, 8, 22, 29, 330, 25.5941, 85.1376),
]
names = {"Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY,
         "Jupiter": swe.JUPITER, "Venus": swe.VENUS, "Saturn": swe.SATURN}
out = []
for place, y, mo, d, h, mi, off, lat, lon in births:
    jd_ut = swe.julday(y, mo, d, h + mi / 60 - off / 60)
    row = {"place": place, "local": [y, mo, d, h, mi], "utcOffsetMinutes": off,
           "latitude": lat, "longitude": lon, "jdUT": jd_ut, "grahas": {}}
    for k, p in names.items():
        xx, _ = swe.calc_ut(jd_ut, p, FLAGS)
        row["grahas"][k] = {"lon": xx[0], "speed": xx[3]}
    row["meanNode"] = swe.calc_ut(jd_ut, swe.MEAN_NODE, FLAGS)[0][0]
    row["trueNode"] = swe.calc_ut(jd_ut, swe.TRUE_NODE, FLAGS)[0][0]
    _, ascmc = swe.houses_ex(jd_ut, lat, lon, b"W", swe.FLG_SIDEREAL | swe.FLG_MOSEPH)
    row["ascendant"] = ascmc[0]
    row["ayanamsa"] = swe.get_ayanamsa_ex_ut(jd_ut, swe.FLG_MOSEPH)[1]
    out.append(row)
json.dump(out, open(sys.argv[1], "w"), indent=1)
print(len(out), "charts")
