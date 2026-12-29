# Third-party assets

Sources and licences of the files the site ships. Check this list before publishing.

## CC0 1.0 (public domain dedication): free for commercial use, no attribution required

Licence text: https://creativecommons.org/publicdomain/zero/1.0/

## Poly Haven (https://polyhaven.com/license)

| Files | Asset page |
| --- | --- |
| `textures/asphalt_02*` | https://polyhaven.com/a/asphalt_02 |
| `textures/bark_brown_02*` | https://polyhaven.com/a/bark_brown_02 |
| `textures/concrete_floor_02*` | https://polyhaven.com/a/concrete_floor_02 |
| `textures/leafy_grass*` | https://polyhaven.com/a/leafy_grass |
| `textures/leaves_forest_ground*` | https://polyhaven.com/a/leaves_forest_ground |
| `textures/oak_wood_planks*` | https://polyhaven.com/a/oak_wood_planks |
| `textures/rectangular_paving*` | https://polyhaven.com/a/rectangular_paving |
| `textures/red_brick*` | https://polyhaven.com/a/red_brick |
| `textures/red_laterite_soil_stones*` | https://polyhaven.com/a/red_laterite_soil_stones |
| `textures/rock_face_03*` | https://polyhaven.com/a/rock_face_03 |
| `textures/rustic_stone_wall_02*` | https://polyhaven.com/a/rustic_stone_wall_02 |
| `textures/white_plaster_02*` | https://polyhaven.com/a/white_plaster_02 |
| `environments/pretoria_gardens*` (Home) | https://polyhaven.com/a/pretoria_gardens |
| `environments/dry_orchard_meadow*` (Construction) | https://polyhaven.com/a/dry_orchard_meadow |
| `environments/champagne_castle_1*` (Ride, mountains) | https://polyhaven.com/a/champagne_castle_1 |
| `environments/hilly_terrain_01*` (Ride, hills) | https://polyhaven.com/a/hilly_terrain_01 |
| `environments/umhlanga_sunrise*` (Ride, coast) | https://polyhaven.com/a/umhlanga_sunrise |
| `environments/studio_small_09.hdr` (Photography light) | https://polyhaven.com/a/studio_small_09 |
| `environments/day.hdr`, `sky.jpg`, `sky-small.jpg` (no longer loaded) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky |
| `models/Camera_01` | https://polyhaven.com/a/Camera_01 |
| `models/periwinkle_plant` | https://polyhaven.com/a/periwinkle_plant |

The images were resized or converted for the web. The panoramas are landscapes elsewhere in the world used as scenery; they are not photographs of places KATRM has built or ridden. `tools/prepare-environments.cjs` makes the background, the lighting file (sun clamped) and `src/three/suns.json`.

`models/Camera_01` was edited: the maker's name, town and serial number printed on the lens ring and bottom plate were painted out and replaced with KATRM lettering (`tools/unbrand-camera.cjs`; originals in `asset-sources/camera/`). The model still has the shape of a classic rangefinder. The heavy brass wear on its textures was painted down to mostly black enamel. The working rear door, latch, pressure plate, chamber, cartridge and film are built in code.

## ambientCG (https://docs.ambientcg.com/license/)

| Files | Asset page |
| --- | --- |
| `textures/leaf/leaf.webp`, `leaf-nor.jpg`, `sprigs.webp` (twigs composed from the leaf set, `tools/compose-sprigs.cjs`) | https://ambientcg.com/view?id=LeafSet022 |

## Grab3D (CC0 1.0)

| Files | Asset page |
| --- | --- |
| `models/rider/rider.glb`, `rider-mobile.glb` | "Man Base Character", https://grab3d.com/models/characters/man-base-character/ |

The character was posed and given a pedalling animation, its fingers curled round the grips, reduced for phones, and repainted and reshaped in KATRM cycling kit (`tools/dress-rider.cjs`; prepared originals in `asset-sources/rider/`). It is a generic figure, not a likeness of Anbu.

## Sound recordings

| Files | Source | Licence |
| --- | --- | --- |
| `audio/sparrow-1.wav` to `sparrow-6.wav` | "House Sparrow.ogg" by Gypsypkd, https://commons.wikimedia.org/wiki/File:House_Sparrow.ogg | Public domain (released by its author) |
| `audio/leaves.wav` | "Rustling leaves (Gravity Sound).wav" by Gravity Sound (https://www.gravitysound.studio/), https://commons.wikimedia.org/wiki/File:Rustling_leaves_(Gravity_Sound).wav | **CC BY 4.0, attribution required**, https://creativecommons.org/licenses/by/4.0/ |

Changes made (`tools/prepare-audio.cjs`; originals in `asset-sources/audio/`): converted to mono 32 kHz, low rumble filtered out, level adjusted; the leaf recording was cross-faded into a loop and the sparrow recording cut into single calls.

### Effects (`audio/fx/`, made by `tools/prepare-sounds.cjs`)

All were trimmed, converted to mono 22.05 kHz and level-adjusted; loops were cross-faded.

| Files | Source | Licence |
| --- | --- | --- |
| `soil`, `gravel` | "Different steps on wood, stone, leaves, gravel and mud" (TinyWorlds; recordings from pdsounds.org), https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud | CC0 |
| `clink`, `wood-1`, `wood-2`, `latch`, `hinge` | "100 CC0 metal and wood SFX" by rubberduck, https://opengameart.org/content/100-cc0-metal-and-wood-sfx | CC0 |
| `stone-1`, `stone-2`, `focus`, `tick` | "100 CC0 SFX #2" by rubberduck, https://opengameart.org/content/100-cc0-sfx-2 | CC0 |
| `paper-1`, `paper-2` | "100 CC0 SFX" by rubberduck, https://opengameart.org/content/100-cc0-sfx | CC0 |
| `drivetrain` | "Bicycle Sounds" (spinning spokes), https://opengameart.org/node/16321 | CC0 |
| `shutter` | "Auslösegeräusch SLR Serienaufnahme mit AF Schärfepriorität" by Smial, https://commons.wikimedia.org/wiki/File:Ausl%C3%B6seger%C3%A4usch_SLR_Serienaufnahme_mit_AF_Sch%C3%A4rfepriorit%C3%A4t.ogg | CC0 |
| `bell` | "Bell-ring" by qubodup, https://commons.wikimedia.org/wiki/File:Bell-ring.flac | CC0 |
| `freewheel` | "Roue libre Campagnolo" by Ludovic Péron, https://commons.wikimedia.org/wiki/File:Roue_libre_Campagnolo.oga | **CC BY-SA 3.0, attribution required; the edited file stays under CC BY-SA 3.0**, https://creativecommons.org/licenses/by-sa/3.0/ |
| `sea` | "Oceanwavescrushing" by Luftrum, https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg | **CC BY 3.0, attribution required**, https://creativecommons.org/licenses/by/3.0/ |
| `tyre`, `wind` | Shaped (filtered and re-pitched) from `leaves.wav` above; no tyre recording with a usable licence was found | CC BY 4.0 (Gravity Sound) |

The CC BY and CC BY-SA credits are also shown on the site, in the footer.

## Photographs: permission to be confirmed by the owner

- `src/Asset/journey/` and `public/og-image.jpg` come from the OMO Bikes interview with Anbu. They are **not** CC0.
- The building photographs in `src/Asset/construction/` and `public/factory-corporate.jpg` were already part of the site; their source and licence were not checked.
- Some page photographs load from images.unsplash.com (Unsplash License).

## Fonts

Instrument Serif and Manrope from Google Fonts (SIL Open Font License).
