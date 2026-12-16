# Data provenance and approximation register

## Packaged source data

### OpenStreetMap

`data/city.json` is a derivative database extracted on 13 December 2026 from the OpenStreetMap API for bbox `21.423,41.991,21.442,42.004`. It contains building footprints, road centre-lines, names, tagged heights, and building levels. Buildings without height tags use `levels × 3.2 m`, or 9.6 m when neither value exists.

- Credit: © OpenStreetMap contributors.
- License: Open Database License 1.0 (ODbL).
- Source and terms: https://www.openstreetmap.org/copyright
- Both `data/city.json` and `data/landscape.json` are offered under ODbL 1.0. The landscape file contains selected water, plaza, park, bridge and fortress ways plus individual tree positions from the same XML download.

### Terrain

`data/terrain.json` is a 39 × 27 crop of the AWS Open Data Skadi tiles N41E021 and N42E021. The renderer interpolates adjacent samples and uses 246 m as its vertical origin. Relief on Kale’s ridge uses the sampled height and blends into the 0.42 vertical scale elsewhere.

- AWS dataset: https://registry.opendata.aws/terrain-tiles/
- NASA SRTM overview: https://www.earthdata.nasa.gov/data/instruments/srtm

## Landmark verification

Coordinates used by the authored landmark layer:

| Landmark | Coordinate | Verification / use |
|---|---:|---|
| Macedonia Square | 41.99612, 21.43170 | Published location; civic tour origin |
| Stone Bridge | 41.99708, 21.43320 | Deck from OSM way 734159692 and pedestrian crossing way 411079115 |
| Archaeological Museum | 41.99679, 21.43446 | Building footprint from OSM way 229930502 |
| Old Bazaar | 41.9997, 21.4358 | Representative district viewpoint |
| Skopje Fortress / Kale | 42.001, 21.4319 | Site outline 474873958, southern curtains 34321902 and 177695166, and flag tower footprints 411111578 and 411111605 |

Cross-check references: Macedonia Square https://en.wikipedia.org/wiki/Macedonia_Square,_Skopje ; Skopje Fortress https://visitmacedonia.mk/about-macedonia/archeological-sites/skopje-fortress ; Stone Bridge https://en.wikipedia.org/wiki/Stone_Bridge_(Skopje)

## Deliberate approximations

- Stone Bridge uses 13 round masonry vaults, with differing spans, dressed arch stones, projecting cutwaters and a central mihrab facing a resting balcony. The walking deck is roughly 6 m wide. Five pier positions follow the spurs in [OSM way 734159692](https://www.openstreetmap.org/way/734159692). The remaining spans and vertical dimensions are estimates. [HAEMUS architectural description](https://haemus.org.mk/stone-bridge/)
- The stepped square-side promenade, low parapets, planters and benches were interpreted from [the view toward Macedonia Square](https://commons.wikimedia.org/wiki/File:Stone_Bridge_Skopje_4.jpg). Individual risers, paving joints and furniture positions are approximate.
- The museum crossing follows [the Bridge of Civilizations outline](https://www.openstreetmap.org/way/734159690). The 30 figures along its sides and one at its center follow the documented arrangement. Poses, likenesses, spacing, bronze finish, open arch ribs and lamps are modeled interpretations. [Kapusta, Geographia Polonica, p. 15](https://rcin.org.pl/igipz/Content/69810/WA51_91141_r2019-t92-no1_G-Polonica-Kapusta.pdf#page=15) · [Bridge photograph](https://commons.wikimedia.org/wiki/File:Eye_Bridge_in_Skopje.jpg) · [BIRN sculpture inventory](https://skopje2014.prizma.mk/en/Sculptures-on-the-Eye-bridge)
- Kale uses separate mapped curtain walls and defensive tower footprints. Tower and wall heights, openings, interior roof profiles, flags, stonework and surface vegetation are estimated. The two prominent southern towers follow the silhouette in the [riverfront photograph](https://commons.wikimedia.org/wiki/File:Kale_-_Skopje.jpg).
- Eight mapped bridge decks use continuous profiles fitted to the rendered terrain at both ends. The intermediate deck elevations and foundations are estimates.
- The equestrian monument and museum façade are sculptural interpretations.
- The Vardar uses the shoreline polygon from OSM way 1529753725. Water highlights, roof colours, windows and supplementary park trees are procedural.
- OSM building heights are often absent, so the fallback rules above create a plausible skyline rather than an exact one.
- Macedonian text is editorial translation for this prototype and should receive native-speaker review before publication.

## Photographic references for the riverfront revision

The linked photographs informed the architectural silhouettes and viewpoints. Façades, stonework, water, foliage and sculptures are generated locally. The surrounding terrain uses a satellite image.

**Satellite imagery.** Sentinel-2 cloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 & 2017). The original `s2cloudless` WMS layer was cropped to 21.345°–21.519° E, 41.938°–42.057° N, reprojected to geographic coordinates, draped on Skadi elevation and blended beneath the central street plan. [EOX](https://cloudless.eox.at) · [2016 layer terms](https://cloudless.eox.at/documentation/faq) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| View | Features used in the model | Photograph |
|---|---|---|
| Vardar and Stone Bridge | Weathered ashlar, arched spans, projecting piers and the relative scale of the museum across the quay | [Inwander riverfront photograph](https://inwander.io/img/4385/skopje-for-2-days-12-lg.jpg) |
| Archaeological Museum | Dark glazing behind pale columns, layered cornices, a triangular central pediment and domed end pavilions. The adjoining footprints are OSM ways 1562150984 and 1562150985. | [Riverfront and museum views](https://culturetrekking.com/skopje-in-one-day) |
| Macedonia Square | Bronze figures around the circular basin and arcs of fountain spray | [Warrior on a Horse](https://humbo.com/mk/warrior-on-a-horse) |
| Old Bazaar | Terracotta roofscape, mosque domes, slender minarets and a mountain horizon | [Bazaar panorama](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/2a/50/ac/54/caption.jpg?w=700) |
| Kale | Tall rectangular towers, narrow slit openings and a crenellated wall on the ridge | [Fortress panorama](https://commons.wikimedia.org/wiki/File:Kale_-_Skopje.jpg) |

The basin skyline in `data/horizon.json` samples the maximum apparent elevation in 720 directions in three distance bands from 1.4 to 30 km, using the two local Skadi tiles. Dimensions of columns, statues, trees, piers and towers are visual estimates. The reflected river shows the actual scene with synthesized ripples. Sun position, clouds, fountain spray and pedestrians are artistic choices.

## Old Bazaar model references

`data/bazaar.json` is derived from the same OpenStreetMap XML and is offered under ODbL 1.0. The district follows [way 1532093164](https://www.openstreetmap.org/way/1532093164). The extraction uses 71 pedestrian and footway lines within that boundary, tests building edges for an unobstructed connection to a lane, and divides the accessible frontages into estimated shop bays. Nearby mapped shop points inform the display types. The street view follows [Kujundžiska](https://www.openstreetmap.org/way/16536306).

The roofs at [Kapan Han](https://www.openstreetmap.org/relation/5360060) and [Suli An](https://www.openstreetmap.org/relation/21405466) leave the mapped courtyards open. The Čifte Hammam model uses [the bath footprint](https://www.openstreetmap.org/way/180363121) and the documented arrangement of two large domes and smaller chamber domes. Dome sizes, roof heights and the courtyard elevations are estimates. [HAEMUS architectural description](https://haemus.org.mk/chifte-hammam/)

Shopfront proportions, projecting shades, paired lanterns and stone paving take their visual cues from [Pudelek’s 2014 Old Bazaar street photograph](https://commons.wikimedia.org/wiki/File:Skopje_(Скопје,_Shkupi)_-_Old_Bazaar_street.JPG) and the [Macedonian Film Agency location guide, page 36](https://filmfund.gov.mk/wp-content/uploads/2020/04/Macedonia_ProductionLocationGuide.pdf#page=36). The scene generates its own textures. Shop signs label trades. Individual tenants, merchandise, building heights without tags, paving patterns and lamp positions are illustrative.

Long mapped building outlines without measured heights are divided into estimated roof sections. The outer footprint and street alignment come from the map. The divisions and eave heights are illustrative. The Bezisten uses a rectangular masonry enclosure with a gate centered in each façade, following the description of the present building in the [tourism agency’s Ottoman monuments guide, page 18](https://tourismmacedonia.gov.mk/wp-content/uploads/2018/09/Otomanskite-spomenici-ENG.pdf#page=18).

## Soundtrack

The soundtrack is generated in real time with the Web Audio API. It is an original seven-eighths sequence grouped 2+2+3, using synthetic drone, plucked melodic oscillators, and low drum-like accents. It samples no recording and copies no song melody. “Macedonian-inspired” refers only to the asymmetric meter and timbral concept.

## Code licenses

- Project-authored HTML/CSS/JavaScript: MIT; see `LICENSE`.
- Three.js: MIT; vendored classic browser bundle version 0.159.0, https://github.com/mrdoob/three.js

