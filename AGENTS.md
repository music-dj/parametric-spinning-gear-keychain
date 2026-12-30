# Project workflow

- Preserve the supplied SCAD dimensions and blind-socket/split-post geometry. Keep the original `reference.scad` locally; do not include supplied reference files in public uploads or packages without confirming redistribution rights.
- Verify geometry with `npm test`; verify the Electron shell with `npm start -- --verify` using isolated test settings.
- Hidden Electron verification windows must disable background throttling. Otherwise PNG decoding and renderer startup can stall while the app is occluded; do not interpret that as a geometry failure.
- Report cold startup separately from the generation time after changing settings. Keep both values in the UI test report.
- Index code locally with Graphify only. Exclude node_modules, generated graphs, work files and secrets; never upload graph outputs.
