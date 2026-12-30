# Data provenance

[Back to the README](../README.md#documentation)

The embedded catalogue (`data/catalogue.txt`, a file of the page's own that it fetches when it
opens, with `data/catalogue.meta.json` beside it recording when it was fetched and from what) is
**2,158 satellites, 319 KB**, built from:

1. **SatNOGS DB** at `https://db.satnogs.org/api/tle/?format=json`, which serves anonymously
   (no API key). 1,437 satellites kept. KNACKSAT-2 comes from here; SatNOGS records its own
   `tle_source` for that object as **Space-Track.org**. SatNOGS DB publishes its data under
   CC BY-SA 4.0, and these element sets carry that licence; the footer credits them (see [*The
   frequency is the one thing that cannot be derived*](doppler-and-radio.md#the-frequency-is-the-one-thing-that-cannot-be-derived)).
2. **CelesTrak** groups (geo, resource, weather, science, military, stations): 721 satellites,
   via a GitHub Actions mirror, because celestrak.org was timing out from the build machine on
   both :80 and :443 at the time (it answers now; the block appears to have been transient or
   rate-limit related). The Starlink and OneWeb groups were deliberately not pulled: thousands of
   near-identical objects would swamp the picker. Seven of their spacecraft are in the catalogue
   anyway (six STARLINK and ONEWEB-0639), because they came in with the SatNOGS list, where each
   has a published downlink, and nothing filtered that list by constellation. Dropping them belongs
   to the next rebuild: done by hand it would change the catalogue count the regression gate
   compares. One, STARLINK-2342, is among the objects the page refuses: SGP4 reads its set, but its
   drag terms run out two days after the epoch (error 1; see [*When the object is no longer there*](staying-current.md#when-the-object-is-no-longer-there)).

Every block was validated before embedding: 69-character lines, matching NORAD IDs across lines 1
and 2, correct mod-10 checksums, and no epoch older than 60 days. 202 duplicates were resolved by
keeping the most recent epoch; 211 stale objects were dropped. Epochs span 2026-07-14 → 2026-09-14.

**Space-Track.org direct access needs an account** (username and password, no anonymous API), so
it is not queried at build time. SatNOGS is the practical substitute and republishes Space-Track
data for exactly this reason.

**What each object is**, for the globe's *By type* and *By purpose*, is `data/satcat.json`, which
`verification/tools/fetch-satcat.js` makes from CelesTrak (Dr T.S. Kelso): from its SATCAT
(`https://celestrak.org/pub/satcat.csv`, the OBJECT_TYPE column) and from 34 of its element-set
lists (`gp.php?GROUP=<list>&FORMAT=csv`, of which only the numbers are read), as they were on
2026-11-20. It holds one letter of type and one of purpose for each of the 2,158, in the
catalogue's order (4,479 bytes), and the sum of the numbers of the catalogue it was made for: a
table made for another catalogue is not read, and the note under the choice says so. An object is
matched to SATCAT by its number only where its designator names the same launch.
`node verification/tools/fetch-satcat.js` re-bakes it, one request per file with a pause between
(`--save <folder>` keeps the answers, `--from <folder>` bakes from kept answers with no request);
since it describes the catalogue it was made with, it is re-baked whenever the catalogue is. **The country borders** (L114) are `data/borders-110m.json` and `data/borders-10m.json`, which `verification/tools/fetch-borders.js` makes from Natural Earth 5.1.2's `admin_0_boundary_lines_land` at the two scales, each source file held to its SHA-256: the lines it calls international boundaries, and apart from them, to be dashed, the ones it calls disputed, indefinite, indeterminate, unrecognized, a line of control or a claim boundary. Its two files do not agree on which those are (Halaib between Egypt and Sudan, Belize, and Syria and Lebanon are disputed in the 1:10m file alone), so the 1:110m lines take their standing from the 1:10m ones they lie along, for each stretch of 50 km or more, and a border does not change it with the globe's surface. That leaves 304 settled lines and 33 dashed at 1:110m, 443 and 66 at 1:10m. The limits of a lease or a buffer zone inside a country are left out, and so are three disputed lines at sea. The 1:10m lines are thinned to within 300 m of the original, and both are kept to a thousandth of a degree. `--save` and `--from` work as for the others.

**The magnetic model** the AR view corrects a compass with is WMM2025, from NOAA's National
Centers for Environmental Information and the British Geological Survey: epoch 2025.0, degree and
order 12, valid to 2030.0, and in the public domain. Its coefficient file, `WMM.COF`, is
`data/WMM.COF`, which `src/lib/ar/wmm.ts` imports as text. It is NOAA's file verbatim: on the old
page it was a literal in `earth/wmm.js`, copied in by script from `WMM2025COF.zip`
(https://www.ncei.noaa.gov/sites/default/files/2024-12/WMM2025COF.zip, 42,887 bytes), and the
bytes are the same now. `verification/fixtures/WMM.COF` is the same file committed as a second copy. The
same zip's `WMM2025_TestValues.txt` is `verification/fixtures/WMM2025_TestValues.txt`, and is what the model
is checked against. The zip's README offers test values of its own; they are the previous model's.

**The realistic surface's maps** ([*The realistic globe*](globe-and-page.md#the-realistic-globe)) are NASA's, baked by the scripts named
there from files kept outside the repository, each script's header giving its source's address:
the Blue Marble Next Generation for August 2004 (NASA Earth Observatory, Reto Stöckli; the 21600 ×
10800 base map) for the ground, and NASA GIBS's `BlueMarble_NextGeneration` tiles of it close up;
the Blue Marble cloud composite (Reto Stöckli, NASA GSFC: `clouds-2048.jpg` is NASA's own 2048 ×
1024 file, the 16384 and the 4096 shrunk from it come from NASA's full-resolution halves (south of 50° S and north of 65° N from the 8192: the halves lack the polar clouds, and do not match where they meet south of Africa, L108), and the 8192 from `cloud_combined_8192.tif`, read from the Internet Archive's
copy of NASA's file, whose size and ETag match NASA's, since NASA's own host no longer answers for
it); the Black Marble 2016 (NASA Earth Observatory, VIIRS); Visible Earth's GEBCO_08 topography;
the Blue Marble Next Generation for April 2004, for where the open sea is; the Deep Star Maps 2020
starless Milky Way (NASA/Goddard Space Flight Center Scientific Visualization Studio, from Gaia DR2:
ESA/Gaia/DPAC); the fainter stars, the HYG database v4.4 (David Nash, astronexus; from Hipparcos, Yale and Gliese; CC BY-SA 4.0, and so is `stars-faint.bin`, L100); and the CGI Moon Kit's colour map (NASA's Scientific Visualization Studio; LRO LROC
WAC, NASA/GSFC/Arizona State University). The page names their makers under the surface's choice, short (L99); this is the full list.

**The AR view's sky atlas** ([*The sky atlas*](ar-sky-view.md#the-sky-atlas)) is `src/lib/sky/atlas-data.ts`, written once by
`scripts/bake/bake-sky-atlas.py` from files kept outside the repository, each at a fixed commit and held to
its sha256: the stars' letters, numbers, distances and classes from the HYG database v4.1 (David Nash,
astronexus; CC BY-SA 4.0), their proper names from the IAU's Working Group on Star Names (adopted to
20 June 2026; CC BY), the borders from N. G. Roman's table (1987, CDS VI/42) as astropy carries it, the
deep-sky objects' places from OpenNGC (Mattia Verga; CC BY-SA 4.0), with Messier's magnitudes and sizes
from d3-celestial (Olaf Frohn) and the globular clusters' magnitudes from W. E. Harris's catalogue
(edition of 2010), the Milky Way's brightness from the page's own map of it (above), and twelve meteor
showers from the International Meteor Organization's calendar for 2027, their radiants checked
against the IAU Meteor Data Center's. What was put right by hand is in the script, each with its reason.
The bright satellites are CelesTrak's *visual* group, fetched when they are wanted and not kept in the
repository.

**Orbits you design are not in this catalogue.** One made in the planner is built in the page from
the elements typed and is never added to the 2,158: the catalogue, its count in the regression gate
and the 3D cloud do not see it, and nothing is requested for it from any host (the suites count the
requests). Its element set is synthetic, numbered `O0001` and up so that it cannot be mistaken for a
real object, and the page says so under the element set. What the browser keeps is the typed
elements, in `localStorage` under `gt.custom` (see *Your own orbits*).
