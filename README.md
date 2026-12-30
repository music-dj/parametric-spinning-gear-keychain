# Parametric Spinning Gear Keychain

[العربية — الشرح بالعربي](README.ar.md)

Create personalized spinning-gear keychains locally, with **Classic or Chunky gears** and an independently selected **Wide or Compact base**. The app includes fast fixed previews, interactive 3D, editable snap-fit dimensions, saved settings, and STL / color 3MF export.

[Download Windows v1.0.0](https://github.com/music-dj/parametric-spinning-gear-keychain/releases/tag/v1.0.0)

![English editor and print-plate layout](docs/app.png)

## Start on Windows

1. Download the portable **Windows x64 ZIP** from [Releases](https://github.com/music-dj/parametric-spinning-gear-keychain/releases/latest).
2. Extract the **complete folder**.
3. Run **ParametricSpinningGearKeychain.exe**. Keep its supporting files beside it.

The portable app includes its fonts and runtime. You do not need Node.js, OpenSCAD, or an online modeling service to use it.

## Choose gears and base independently

| Gear style | Editable preset |
|---|---|
| **Classic (original code)** | 12 teeth, module 1.5, 5 mm gear thickness, 1.2 mm letter depth, 9.5 mm Baloo 2 Bold text |
| **Chunky (reference model)** | 10 teeth, module 1.4, 7.4 mm gear thickness, 0.6 mm letter depth, 7 mm DejaVu Serif Bold text |

![Assembled Classic gears with the wide base](docs/assembled.png)

![Chunky teeth and serif lettering](docs/chunky.png)

| Base style | Editable preset |
|---|---|
| **Wide (original base)** | Wider backing with an external key-ring loop; 2.6 mm base thickness and 6 mm loop hole |
| **Compact (second model)** | Smaller pill-shaped backing with an integrated ring hole and lower chamfer; 15.5 mm width, 2.8 mm thickness and 5.2 mm hole |

![Compact base with the ring hole integrated into its end](docs/compact.png)

Find both selectors under **Gear settings**. Changing a gear style does not change your base style. Selecting a style stages its editable preset; press **Generate** to apply it. Saved custom values are restored directly. **Base padding** controls the wide base; **Compact base width** controls the compact base.

The Chunky tooth outline was measured from a user-provided model. Its recorded outer-profile comparison exceeds 99.99% area overlap at the measured reference settings. This comparison concerns the tooth contour, not the entire assembly. The working blind sockets and split-post mechanism remain based on the first design.

## Preview and generation

- **Fast static image:** lightweight geometry becomes a fixed image. Use **Angled**, **Side**, or **Top** to change the view without rebuilding the geometry.
- **Interactive 3D:** rotate and zoom the full-quality model.
- **Generate:** edits wait for this button. The app disables exports when settings change so you cannot silently export the previous design.
- **Save settings:** saves the last generated settings and selected fixed view. Successful generation also remembers settings automatically.
- **Load saved / Reset defaults:** stage values until you press Generate.

The recorded UI check measured about **0.15 seconds** for its initial preview and **0.07 seconds** after changing the name on the development computer. Timing varies with the computer, font and name length. Cold startup and generation timings are recorded separately.

## Layout and export

**Print plate** puts the base and gears in separate rows. Raised letters stay on their matching gears for multicolor printing. **Assembled** stacks the gears over the axles for visual inspection. Use Print plate for separate-part printing; Assembled is not a print-in-place guarantee. **Spin angle** changes neighboring gear phases in opposite directions for inspection.

**Export layer** offers:

- **All layers**
- **Layer 1 — base & axles**
- **Layer 2 — gears**
- **Layer 3 — letters**

An individually selected layer is lowered to Z=0. Export follows your selected layout and layer, and always builds full-quality geometry even from fast mode.

**STL** contains geometry without colors and joins touching gear/letter surfaces. **Color 3MF** retains separate parts and material assignments. Open 3MF as a **project** in the slicer to preserve those assignments; choose your physical spools there.

## Controls

| Group | Settings |
|---|---|
| Name & text | Name (up to 20 characters), font, font style, letter size, depth and boldness |
| Gear settings | Independent gear/base styles, module, even tooth count, gear thickness, top-cap thickness, mesh clearance and spin angle |
| Blind snap-fit axles | Axle diameter and radial clearance, base thickness, standoff collar, retention-lip height and overhang, flex-slot width |
| Keychain loop | Compact-base width, outer/inner loop diameters and wide-base padding |
| Layout & export | Print plate or Assembled; all parts or one layer |
| Colors | Base, gears and raised letters |

Included fonts: **Fredoka, Chewy, Baloo 2, Sniglet, Coiny and DejaVu Serif**. Some families have fewer native weights than the style selector; the closest available native weight is used. Adjustable **Letter boldness** adds a geometric stroke offset. A space creates a blank gear between words.

## Build and test from source

Install [Node.js](https://nodejs.org/) with npm. Development and verification used Windows x64 and Node.js 24; other platforms have not been verified.

```sh
git clone https://github.com/music-dj/parametric-spinning-gear-keychain.git
cd parametric-spinning-gear-keychain
npm install
npm start
```

```sh
npm test
npm start -- --verify
```

`npm test` checks closed meshes, joined bases/axles, blind sockets with solid roofs, digital axle/gear clearance, tooth meshing through half a tooth period, both base and gear styles, layer exports, colors, six font families and invalid settings. The UI check uses isolated test settings to verify manual generation, views, preset independence, saved custom values and exports.

Reports and screenshots are in [`docs/`](docs/). Generated STL and 3MF examples are in [`examples/`](examples/).

## Fit and implementation notes

Physical snap fit depends on material and printer calibration. **Physical printing has not been tested.** Print a small fit sample before committing to a full batch. The socket subtraction follows the original design's offsets: its undercut extends 0.1 mm beyond nominal socket depth, so the effective roof is the top-cap setting minus 0.1 mm.

Original user-supplied reference files are not distributed here. This repository contains the application implementation and the measured tooth-profile data, without claiming ownership of those original references or affiliation with their creators.

The local renderer retains compatibility mode (`sandbox: false`) with Node integration disabled, context isolation enabled, and navigation/new windows blocked. This reduces renderer isolation and is documented for source reviewers. The portable Windows build is unsigned.

Font and dependency terms remain separate from application licensing. See [third-party notices](THIRD_PARTY_NOTICES.md) and the included licenses in [`assets/fonts/`](assets/fonts/).
