#!/usr/bin/env sh
# Downloads NASA JPL's DE440s planetary ephemeris (1849–2150, about 32 MB),
# which is free to use. Use de440.bsp (1550–2650, about 114 MB) for older dates.
set -eu
mkdir -p data
curl -fL -o data/de440s.bsp https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp
echo "Saved data/de440s.bsp. Run tests with: DE_FILE=data/de440s.bsp npm test"
