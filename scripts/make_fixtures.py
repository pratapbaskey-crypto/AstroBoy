"""Generate reference positions with Skyfield (independent, well-tested
implementation) for the engine's tests. Usage:
    python scripts/make_fixtures.py path/to/de421.bsp out.json
"""
import json, sys
from skyfield.api import load_file, load
from skyfield.framelib import ecliptic_frame

eph = load_file(sys.argv[1])
ts = load.timescale(builtin=True)
earth = eph["earth"]
names = {"Sun": "sun", "Moon": "moon", "Mercury": "mercury", "Venus": "venus",
         "Mars": "mars", "Jupiter": "jupiter barycenter", "Saturn": "saturn barycenter",
         "Uranus": "uranus barycenter", "Neptune": "neptune barycenter", "Pluto": "pluto barycenter"}
# Spread across the DE421 span (1900-2050), including near-midnight times.
jds = [2415030.5 + i * 2011.37 for i in range(27)] + [2451545.0, 2447892.5, 2460676.4999]
out = []
for jd in jds:
    t = ts.tt_jd(jd)
    row = {"jdTT": jd, "bodies": {}}
    for k, n in names.items():
        lat, lon, dist = earth.at(t).observe(eph[n]).apparent().frame_latlon(ecliptic_frame)
        row["bodies"][k] = {"lon": lon.degrees, "lat": lat.degrees}
    t1 = ts.ut1_jd(jd)
    row["ut1"] = {"jdUT1": jd, "gastHours": float(t1.gast)}
    out.append(row)
json.dump(out, open(sys.argv[2], "w"), indent=1)
print(len(out), "rows")
