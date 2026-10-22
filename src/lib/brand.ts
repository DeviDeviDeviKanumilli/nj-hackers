// The palette as literal hex, for React Bits props. Canvas and WebGL effects can't read CSS
// custom properties (a var() colour silently turns black, white or transparent), so they take
// these. Keep in step with the tokens at the top of src/styles/base.css.
export const brand = {
  graphite: "#0e1013",
  night: "#1a1d22",
  nightUp: "#23272e",
  paper: "#d3d9dc",
  steel: "#95a2a9",
  ink: "#02097f",
  arc: "#5b67ff",
  copper: "#c07a3e",
  filament: "#ffb877",
  snow: "#eef1f3",
  mist: "#aeb7bd",
} as const;
