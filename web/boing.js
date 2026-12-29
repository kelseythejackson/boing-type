/*! Boing | Copyright (c) 2026 Kelsey Jackson | MIT license | https://github.com/kelseythejackson/boing-type */
/* Boing runtime: splits a word into letters and runs enter, exit, morph and pointer response. */
class Boing {
  // Advance widths in em. build.sh rewrites this line from the font.
  static ADV = { " ": 0.26, B: 0.692, O: 0.754, I: 0.304, N: 0.732, G: 0.734, A: 0.766, C: 0.704, D: 0.744, E: 0.624, F: 0.605, H: 0.732, J: 0.62, K: 0.736, L: 0.59, M: 0.896, P: 0.675, Q: 0.762, R: 0.71, S: 0.668, T: 0.654, U: 0.728, V: 0.746, W: 1.052, X: 0.74, Y: 0.726, Z: 0.652, 0: 0.668, 1: 0.433, 2: 0.648, 3: 0.662, 4: 0.718, 5: 0.657, 6: 0.682, 7: 0.634, 8: 0.682, 9: 0.682, ".": 0.272, ",": 0.284, ":": 0.284, ";": 0.296, "'": 0.268, "\"": 0.53, "-": 0.4, "+": 0.586, "/": 0.522, "(": 0.397, ")": 0.397, "#": 0.748, "!": 0.324, "?": 0.628, "&": 0.805 };
  // Kerning in thousandths of an em. Splitting a word turns off the font's own, so it is repeated here.
  static KERN = { B: { A: -46, J: -32, S: -16, T: -56, V: -48, W: -42, X: -52, Y: -70, Z: -20, 1: -62, 2: -20, 3: -26, 4: -18, 5: -12, 7: -54, 9: -12, ".": -24, ",": -48, ":": -26, ";": -28, "'": -46, "\"": -46, "-": -42, "+": -38, "/": -54, ")": -40, "#": -16, "?": -58 }, O: { A: -48, J: -32, T: -22, V: -44, W: -36, X: -46, Y: -54, Z: -14, 1: -36, 2: -16, 3: -32, 7: -22, ".": -44, ",": -58, ":": -18, ";": -24, "'": -18, "\"": -16, "/": -50, ")": -34, "?": -22 }, I: { A: -20, J: -30, T: -22, V: -18, X: -20, Y: -40, 1: -30, 7: -22, ".": -22, ",": -30, "'": -14, "\"": -14, "-": -28, "+": -26, "/": -24, "?": -26 }, N: { A: -16, J: -26, T: -16, V: -14, X: -16, Y: -36, 1: -26, 7: -16, ".": -18, ",": -28, "-": -24, "+": -22, "/": -20, "?": -22 }, G: { A: -48, J: -20, S: -18, T: -42, V: -52, W: -44, X: -54, Y: -74, Z: -12, 1: -56, 3: -14, 5: -14, 7: -42, 9: -14, ".": -22, ",": -46, ":": -18, ";": -30, "'": -40, "\"": -30, "-": -12, "/": -58, ")": -42, "?": -36 }, A: { B: -16, O: -48, I: -20, N: -16, G: -46, A: -38, C: -44, D: -14, E: -14, F: -12, H: -16, J: -46, L: -12, M: -18, P: -12, Q: -50, R: -12, S: -60, T: -104, U: -30, V: -94, W: -88, X: -48, Y: -116, Z: -24, 0: -44, 1: -106, 2: -22, 3: -38, 4: -44, 5: -36, 6: -46, 7: -98, 8: -40, 9: -56, ".": -22, ",": -34, ":": -36, ";": -36, "'": -90, "\"": -90, "-": -106, "+": -96, "/": -38, "(": -44, ")": -58, "#": -42, "!": -40, "?": -102, "&": -26 }, C: { O: -38, G: -38, A: -66, C: -36, J: -46, Q: -42, S: -42, T: -34, U: -22, V: -60, W: -54, X: -70, Y: -68, Z: -36, 0: -36, 1: -48, 2: -34, 3: -40, 4: -32, 5: -40, 6: -38, 7: -36, 8: -30, 9: -34, ".": -38, ",": -62, ":": -38, ";": -46, "'": -40, "\"": -40, "-": -60, "+": -54, "/": -76, "(": -36, ")": -76, "#": -30, "!": -34, "?": -36, "&": -24 }, D: { A: -60, J: -46, S: -24, T: -34, V: -56, W: -48, X: -60, Y: -64, Z: -28, 1: -48, 2: -28, 3: -46, 4: -14, 5: -20, 7: -34, 9: -20, ".": -56, ",": -72, ":": -30, ";": -36, "'": -28, "\"": -28, "-": -20, "+": -18, "/": -64, ")": -48, "#": -16, "?": -34, "&": -12 }, E: { O: -24, G: -22, A: -30, C: -20, J: -32, Q: -26, S: -36, T: -22, V: -38, W: -34, X: -42, Y: -44, Z: -16, 0: -20, 1: -50, 2: -14, 3: -26, 4: -24, 5: -24, 6: -22, 7: -22, 8: -16, 9: -34, ".": -14, ",": -30, ":": -22, ";": -30, "'": -42, "\"": -42, "-": -56, "+": -54, "/": -30, "(": -22, ")": -50, "#": -24, "!": -20, "?": -40, "&": -12 }, F: { B: -12, O: -32, I: -16, N: -12, G: -32, A: -92, C: -34, H: -12, J: -92, M: -14, Q: -36, S: -32, U: -22, V: -28, W: -24, X: -40, Y: -34, Z: -14, 0: -36, 1: -38, 2: -42, 3: -36, 4: -60, 5: -52, 6: -42, 8: -34, 9: -28, ".": -98, ",": -104, ":": -42, ";": -48, "'": -32, "\"": -32, "-": -46, "+": -44, "/": -96, "(": -40, ")": -48, "#": -22, "!": -30, "?": -28, "&": -54 }, H: { A: -16, J: -26, T: -16, V: -14, X: -16, Y: -36, 1: -26, 7: -16, ".": -18, ",": -28, "-": -24, "+": -22, "/": -20, "?": -22 }, J: { A: -22, J: -28, T: -12, V: -20, W: -12, X: -22, Y: -34, 1: -30, 4: -12, 7: -12, ".": -28, ",": -32, "'": -16, "\"": -16, "-": -18, "+": -16, "/": -26, "?": -18 }, K: { B: -32, O: -62, I: -34, N: -32, G: -62, A: -58, C: -60, D: -28, E: -28, F: -26, H: -32, J: -74, K: -24, L: -26, M: -34, P: -26, Q: -66, R: -26, S: -76, T: -64, U: -46, V: -80, W: -76, X: -68, Y: -88, Z: -44, 0: -60, 1: -102, 2: -42, 3: -72, 4: -84, 5: -68, 6: -62, 7: -64, 8: -54, 9: -72, ".": -42, ",": -52, ":": -64, ";": -54, "'": -92, "\"": -90, "-": -112, "+": -110, "/": -56, "(": -60, ")": -76, "#": -78, "!": -58, "?": -86, "&": -60 }, L: { B: -24, O: -54, I: -28, N: -24, G: -54, A: -28, C: -54, D: -20, E: -20, F: -18, H: -24, J: -28, K: -16, L: -18, M: -22, P: -18, Q: -58, R: -18, S: -46, T: -118, U: -44, V: -108, W: -102, X: -40, Y: -130, Z: -14, 0: -54, 1: -120, 2: -12, 3: -24, 4: -22, 5: -22, 6: -44, 7: -114, 8: -24, 9: -50, ".": -12, ",": -28, ":": -20, ";": -28, "'": -104, "\"": -104, "-": -118, "+": -108, "/": -28, "(": -60, ")": -48, "#": -20, "!": -30, "?": -116, "&": -12 }, M: { A: -18, J: -28, T: -12, V: -16, X: -18, Y: -36, 1: -28, 7: -12, ".": -20, ",": -28, "'": -12, "\"": -12, "-": -26, "+": -20, "/": -22, "?": -20 }, P: { A: -78, C: -12, J: -80, Q: -14, S: -22, T: -24, U: -12, V: -40, W: -34, X: -52, Y: -48, Z: -28, 0: -16, 1: -30, 2: -30, 3: -36, 4: -38, 5: -38, 6: -22, 7: -24, 8: -20, 9: -14, ".": -82, ",": -88, ":": -20, ";": -26, "'": -20, "\"": -20, "-": -26, "+": -24, "/": -80, "(": -20, ")": -66, "!": -24, "?": -18, "&": -40 }, Q: { A: -24, J: -36, T: -26, V: -34, W: -26, X: -34, Y: -54, 1: -40, 3: -20, 7: -26, ".": -14, ",": -22, ":": -12, ";": -12, "'": -22, "\"": -20, "-": -14, "+": -12, "/": -28, ")": -24, "?": -26 }, R: { O: -12, A: -54, J: -66, Q: -14, S: -24, T: -44, V: -58, W: -52, X: -60, Y: -70, Z: -28, 1: -52, 2: -30, 3: -46, 4: -52, 5: -22, 7: -46, 9: -20, ".": -38, ",": -50, ":": -36, ";": -38, "'": -42, "\"": -42, "-": -48, "+": -46, "/": -54, ")": -48, "#": -32, "?": -40, "&": -24 }, S: { A: -50, J: -30, Q: -14, S: -24, T: -36, V: -58, W: -52, X: -60, Y: -68, Z: -22, 1: -50, 2: -20, 3: -24, 4: -14, 5: -20, 7: -36, 9: -20, ".": -24, ",": -48, ":": -24, ";": -38, "'": -42, "\"": -42, "-": -42, "+": -36, "/": -58, ")": -48, "#": -14, "?": -38 }, T: { B: -16, O: -22, I: -20, N: -16, G: -22, A: -104, C: -22, E: -12, H: -16, J: -114, M: -12, Q: -26, S: -22, U: -14, V: -20, W: -14, X: -30, Y: -26, 0: -24, 1: -30, 2: -30, 3: -26, 4: -82, 5: -46, 6: -34, 8: -32, 9: -16, ".": -110, ",": -114, ":": -32, ";": -38, "'": -24, "\"": -24, "-": -36, "+": -34, "/": -108, "(": -32, ")": -40, "!": -22, "?": -18, "&": -66 }, U: { A: -30, J: -38, T: -14, V: -28, W: -22, X: -30, Y: -38, 1: -34, 3: -16, 4: -14, 7: -14, ".": -36, ",": -42, "'": -24, "\"": -24, "-": -22, "+": -20, "/": -34, ")": -18, "?": -22 }, V: { B: -14, O: -44, I: -18, N: -14, G: -44, A: -94, C: -42, H: -14, J: -104, M: -16, Q: -48, S: -44, T: -20, U: -28, V: -36, W: -32, X: -48, Y: -44, Z: -24, 0: -42, 1: -56, 2: -52, 3: -50, 4: -84, 5: -54, 6: -44, 7: -20, 8: -36, 9: -36, ".": -100, ",": -104, ":": -48, ";": -56, "'": -44, "\"": -44, "-": -58, "+": -56, "/": -98, "(": -42, ")": -58, "#": -32, "!": -38, "?": -40, "&": -56 }, W: { O: -36, G: -36, A: -88, C: -36, J: -96, Q: -40, S: -36, T: -14, U: -22, V: -32, W: -24, X: -40, Y: -38, Z: -18, 0: -36, 1: -50, 2: -46, 3: -42, 4: -78, 5: -48, 6: -38, 7: -14, 8: -30, 9: -30, ".": -92, ",": -98, ":": -42, ";": -48, "'": -42, "\"": -36, "-": -48, "+": -46, "/": -90, "(": -36, ")": -60, "#": -26, "!": -34, "?": -34, "&": -50 }, X: { B: -16, O: -46, I: -20, N: -16, G: -46, A: -48, C: -44, D: -12, E: -12, H: -16, J: -64, M: -18, Q: -50, S: -54, T: -30, U: -30, V: -48, W: -40, X: -58, Y: -54, Z: -36, 0: -44, 1: -66, 2: -34, 3: -62, 4: -76, 5: -56, 6: -46, 7: -32, 8: -38, 9: -46, ".": -34, ",": -44, ":": -56, ";": -46, "'": -58, "\"": -56, "-": -76, "+": -74, "/": -48, "(": -44, ")": -68, "#": -42, "!": -42, "?": -50, "&": -50 }, Y: { B: -36, O: -54, I: -40, N: -36, G: -54, A: -116, C: -54, D: -32, E: -32, F: -30, H: -36, J: -126, K: -28, L: -30, M: -36, P: -30, Q: -58, R: -30, S: -50, T: -26, U: -38, V: -44, W: -38, X: -54, Y: -50, Z: -30, 0: -56, 1: -64, 2: -58, 3: -60, 4: -106, 5: -68, 6: -64, 7: -26, 8: -58, 9: -42, ".": -122, ",": -126, ":": -56, ";": -62, "'": -54, "\"": -52, "-": -68, "+": -66, "/": -120, "(": -58, ")": -64, "#": -40, "!": -46, "?": -46, "&": -78 }, Z: { O: -14, G: -14, A: -24, C: -12, J: -24, Q: -18, S: -22, V: -24, W: -18, X: -36, Y: -30, 0: -12, 1: -26, 3: -18, 4: -16, 5: -18, 6: -14, 9: -14, ",": -24, ":": -16, ";": -24, "'": -22, "\"": -22, "-": -40, "+": -38, "/": -24, "(": -12, ")": -44, "?": -16 }, 0: { A: -44, J: -36, T: -24, V: -42, W: -36, X: -44, Y: -56, Z: -12, 1: -38, 2: -12, 3: -30, 7: -26, ".": -48, ",": -54, ":": -20, ";": -20, "'": -18, "\"": -18, "-": -12, "/": -48, ")": -32, "?": -26 }, 1: { A: -14, J: -24, T: -16, V: -12, X: -14, Y: -34, 1: -24, 7: -16, ".": -18, ",": -26, "-": -22, "+": -20, "/": -18, "?": -20 }, 2: { A: -22, J: -22, Q: -12, S: -22, T: -38, V: -56, W: -48, X: -34, Y: -62, 1: -44, 3: -16, 4: -14, 5: -16, 7: -38, 9: -20, ",": -22, ":": -14, ";": -22, "'": -34, "\"": -34, "-": -48, "+": -46, "/": -22, ")": -42, "#": -12, "?": -32 }, 3: { A: -40, J: -22, T: -38, V: -38, W: -32, X: -40, Y: -60, 1: -52, 3: -16, 7: -40, ".": -16, ",": -40, ":": -16, ";": -18, "'": -34, "\"": -36, "-": -32, "+": -28, "/": -44, ")": -30, "?": -40 }, 4: { A: -44, J: -20, S: -32, T: -86, U: -12, V: -76, W: -70, X: -76, Y: -98, 1: -88, 3: -14, 5: -14, 7: -82, 9: -38, ".": -20, ",": -44, ":": -14, ";": -40, "'": -66, "\"": -56, "-": -34, "+": -24, "/": -54, "(": -18, ")": -66, "!": -26, "?": -84 }, 5: { A: -50, J: -22, Q: -12, S: -22, T: -48, V: -56, W: -50, X: -58, Y: -72, Z: -16, 1: -68, 2: -14, 3: -20, 5: -18, 7: -48, 9: -18, ".": -24, ",": -46, ":": -18, ";": -34, "'": -52, "\"": -50, "-": -24, "+": -22, "/": -60, ")": -46, "?": -54 }, 6: { A: -46, J: -22, S: -20, T: -42, V: -54, W: -48, X: -56, Y: -76, Z: -14, 1: -58, 2: -12, 3: -18, 5: -18, 7: -42, 9: -16, ".": -22, ",": -46, ":": -18, ";": -34, "'": -50, "\"": -50, "-": -28, "+": -24, "/": -56, ")": -44, "?": -46 }, 7: { O: -24, G: -24, A: -80, C: -24, J: -88, Q: -28, S: -22, U: -14, V: -20, W: -14, X: -32, Y: -26, 0: -26, 1: -28, 2: -30, 3: -26, 4: -70, 5: -40, 6: -30, 8: -22, 9: -16, ".": -84, ",": -90, ":": -28, ";": -34, "'": -24, "\"": -24, "-": -38, "+": -36, "/": -82, "(": -28, ")": -40, "!": -22, "?": -18, "&": -42 }, 8: { A: -40, J: -22, T: -32, V: -36, W: -30, X: -38, Y: -58, 1: -48, 3: -16, 7: -32, ".": -16, ",": -40, ":": -14, ";": -16, "'": -32, "\"": -32, "-": -32, "+": -26, "/": -42, ")": -26, "?": -34 }, 9: { A: -46, J: -46, T: -20, V: -42, W: -34, X: -46, Y: -50, Z: -14, 1: -32, 2: -14, 3: -32, 4: -16, 7: -22, ".": -52, ",": -58, ":": -16, ";": -24, "'": -16, "\"": -16, "-": -16, "+": -14, "/": -50, ")": -34, "?": -20 }, ".": { B: -20, O: -44, I: -24, N: -20, G: -44, A: -22, C: -44, D: -16, E: -16, F: -14, H: -20, J: -22, K: -12, L: -14, M: -22, P: -14, Q: -48, R: -14, S: -38, T: -110, U: -36, V: -100, W: -92, X: -34, Y: -122, 0: -48, 1: -112, 3: -16, 4: -22, 5: -14, 6: -38, 7: -104, 8: -16, 9: -42, ",": -24, ":": -14, ";": -24, "'": -96, "\"": -96, "-": -78, "+": -68, "/": -22, "(": -50, ")": -44, "#": -22, "!": -24, "?": -108 }, ",": { B: -36, O: -50, I: -38, N: -36, G: -50, A: -50, C: -52, D: -32, E: -32, F: -30, H: -36, J: -38, K: -28, L: -30, M: -38, P: -30, Q: -54, R: -30, S: -50, T: -124, U: -50, V: -112, W: -106, X: -68, Y: -130, Z: -26, 0: -52, 1: -126, 2: -24, 3: -32, 4: -26, 5: -32, 6: -42, 7: -118, 8: -28, 9: -58, ".": -24, ",": -48, ":": -30, ";": -50, "'": -110, "\"": -110, "-": -74, "+": -64, "/": -50, "(": -56, ")": -76, "#": -26, "!": -42, "?": -122, "&": -22 }, ":": { O: -18, G: -18, A: -36, C: -18, J: -26, Q: -22, S: -22, T: -32, V: -48, W: -42, X: -56, Y: -56, Z: -14, 0: -20, 1: -30, 2: -12, 3: -20, 4: -14, 5: -20, 6: -22, 7: -32, 8: -14, 9: -16, ".": -14, ",": -36, ":": -20, ";": -26, "'": -20, "\"": -20, "-": -40, "+": -38, "/": -36, "(": -20, ")": -60, "#": -12, "!": -20, "?": -18 }, ";": { O: -16, G: -16, A: -70, C: -16, J: -44, Q: -20, S: -20, T: -30, V: -46, W: -40, X: -56, Y: -52, Z: -34, 0: -18, 1: -28, 2: -28, 3: -32, 4: -30, 5: -32, 6: -22, 7: -30, 8: -14, 9: -14, ".": -38, ",": -62, ":": -18, ";": -24, "'": -18, "\"": -18, "-": -38, "+": -36, "/": -70, "(": -20, ")": -60, "!": -20, "?": -16, "&": -26 }, "'": { B: -24, O: -54, I: -26, N: -24, G: -52, A: -104, C: -52, D: -20, E: -20, F: -18, H: -24, J: -112, K: -16, L: -18, M: -26, P: -18, Q: -58, R: -18, S: -54, T: -20, U: -32, V: -38, W: -42, X: -50, Y: -44, Z: -24, 0: -52, 1: -60, 2: -64, 3: -56, 4: -94, 5: -62, 6: -54, 7: -20, 8: -46, 9: -52, ".": -108, ",": -114, ":": -60, ";": -68, "'": -46, "\"": -46, "-": -76, "+": -74, "/": -106, "(": -52, ")": -58, "#": -50, "!": -40, "?": -50, "&": -66 }, "\"": { B: -24, O: -52, I: -28, N: -24, G: -52, A: -104, C: -52, D: -20, E: -20, F: -18, H: -24, J: -114, K: -18, L: -18, M: -26, P: -18, Q: -56, R: -18, S: -50, T: -22, U: -34, V: -38, W: -36, X: -50, Y: -46, Z: -26, 0: -52, 1: -60, 2: -58, 3: -56, 4: -94, 5: -64, 6: -54, 7: -22, 8: -46, 9: -42, ".": -110, ",": -114, ":": -54, ";": -62, "'": -46, "\"": -46, "-": -66, "+": -64, "/": -108, "(": -52, ")": -58, "#": -38, "!": -40, "?": -46, "&": -66 }, "-": { B: -24, I: -28, N: -24, A: -106, D: -20, E: -20, F: -18, H: -24, J: -62, K: -16, L: -18, M: -26, P: -18, Q: -14, R: -18, S: -40, T: -36, U: -22, V: -58, W: -48, X: -76, Y: -68, Z: -40, 0: -12, 1: -60, 2: -50, 3: -58, 4: -24, 5: -54, 6: -16, 7: -36, 8: -32, 9: -28, ".": -78, ",": -94, ":": -40, ";": -48, "'": -42, "\"": -42, "-": -18, "+": -16, "/": -110, "(": -14, ")": -98, "#": -28, "!": -46, "?": -38, "&": -28 }, "+": { B: -22, I: -26, N: -22, A: -96, D: -18, E: -18, F: -16, H: -22, J: -52, K: -14, L: -16, M: -20, P: -16, Q: -12, R: -16, S: -34, T: -34, U: -20, V: -56, W: -46, X: -74, Y: -66, Z: -38, 1: -54, 2: -44, 3: -52, 4: -18, 5: -52, 6: -14, 7: -34, 8: -26, 9: -24, ".": -68, ",": -84, ":": -38, ";": -46, "'": -40, "\"": -32, "-": -16, "+": -14, "/": -102, "(": -12, ")": -96, "#": -22, "!": -44, "?": -32, "&": -18 }, "/": { B: -20, O: -50, I: -24, N: -20, G: -50, A: -100, C: -48, D: -16, E: -16, F: -14, H: -20, J: -110, K: -14, L: -14, M: -22, P: -14, Q: -54, R: -14, S: -52, T: -20, U: -32, V: -36, W: -40, X: -48, Y: -44, Z: -24, 0: -48, 1: -64, 2: -62, 3: -58, 4: -90, 5: -60, 6: -50, 7: -20, 8: -42, 9: -46, ".": -106, ",": -110, ":": -58, ";": -64, "'": -46, "\"": -46, "-": -68, "+": -66, "/": -104, "(": -48, ")": -58, "#": -42, "!": -40, "?": -50, "&": -62 }, "(": { O: -34, G: -34, A: -58, C: -32, J: -76, Q: -38, S: -48, T: -40, U: -18, V: -58, W: -60, X: -68, Y: -64, Z: -44, 0: -32, 1: -88, 2: -42, 3: -70, 4: -76, 5: -44, 6: -34, 7: -40, 8: -26, 9: -44, ".": -44, ",": -52, ":": -60, ";": -54, "'": -68, "\"": -68, "-": -98, "+": -96, "/": -58, "(": -32, ")": -72, "#": -58, "!": -32, "?": -70, "&": -46 }, ")": { A: -44, J: -42, T: -32, V: -42, W: -36, X: -44, Y: -58, Z: -12, 1: -40, 2: -14, 3: -30, 4: -14, 7: -32, ".": -50, ",": -56, ":": -20, ";": -22, "'": -22, "\"": -22, "-": -14, "+": -12, "/": -48, ")": -32, "#": -20, "?": -30 }, "#": { A: -42, J: -20, S: -14, V: -32, W: -26, X: -42, Y: -40, 1: -24, 3: -12, 5: -12, ".": -22, ",": -44, ":": -12, ";": -20, "'": -14, "\"": -14, "-": -28, "+": -22, "/": -54, "(": -20, ")": -58, "!": -18 }, "!": { A: -40, J: -38, T: -22, V: -38, W: -34, X: -42, Y: -46, 1: -46, 2: -12, 3: -28, 4: -34, 7: -22, ".": -24, ",": -40, ":": -20, ";": -20, "'": -36, "\"": -38, "-": -46, "+": -44, "/": -38, ")": -32, "#": -18, "?": -34 }, "?": { O: -14, G: -14, A: -84, C: -16, J: -94, Q: -18, S: -16, U: -16, V: -36, W: -26, X: -46, Y: -42, Z: -14, 0: -18, 1: -24, 2: -24, 3: -26, 4: -46, 5: -44, 6: -26, 8: -26, ".": -90, ",": -96, ":": -14, ";": -20, "'": -14, "\"": -14, "-": -32, "+": -26, "/": -88, "(": -22, ")": -66, "!": -28, "?": -12, "&": -46 }, "&": { O: -16, G: -18, A: -24, C: -18, J: -28, Q: -20, S: -46, T: -50, U: -18, V: -74, W: -66, X: -34, Y: -90, 0: -22, 1: -66, 3: -20, 4: -22, 5: -20, 6: -24, 7: -50, 8: -20, 9: -34, ".": -16, ",": -28, ":": -30, ";": -28, "'": -58, "\"": -48, "-": -32, "+": -30, "/": -30, "(": -28, ")": -50, "#": -22, "!": -30, "?": -46 } };

  static #words = new Set();          // weak references, so removed words can be cleaned up
  static #on = new WeakMap();         // element -> its word
  static #media;
  static #pageStill = "auto";
  #fallback; #eye; #label; #ref; #plain = false; #gone = false; #still = "auto";

  constructor(el, word, options) {
    if (!(el instanceof Element)) {
      throw new TypeError(`Boing needs an element to draw in, but got ${el}. Check the id, and that this runs after the HTML is in the page.`);
    }
    if (word !== null && typeof word === "object") [word, options] = [undefined, word];
    const { idle = false, still = "auto", start = "enter", label, fallback = false } = options ?? {};
    const state = { enter: "in", open: "open", closed: "closed" }[start];
    if (!state) throw new RangeError(`Boing's start option is "enter", "open" or "closed", but got "${start}".`);
    // Without a word, use the text already in the page. A second Boing on one element replaces the first.
    const old = Boing.#on.get(el);
    if (word === undefined) word = old ? old.label : el.textContent.trim();
    this.#fallback = fallback;
    const next = this.#read(word);    // before anything is touched, so a bad word leaves the page alone
    old?.destroy();
    this.el = el;
    this.run = 0;               // cancels older changes when a new action starts
    this.#label = document.createElement("span");
    this.#label.className = "label";
    this.#take(next);
    if (label !== undefined) this.label = label;
    this.idle = idle;
    this.#still = still;
    Boing.#on.set(el, this);
    Boing.#words.add(this.#ref = new WeakRef(this));
    el.toggleAttribute("data-still", this.#wantsStill());
    this.#build(state);
    this.#eye = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting));
    this.#eye.observe(el);
  }

  /** Stops everything and puts plain text back in the element. */
  destroy() {
    if (this.#gone) return;
    this.#gone = true;
    this.run++;
    this.#eye.disconnect();
    Boing.#words.delete(this.#ref);
    Boing.#on.delete(this.el);
    for (const name of ["data-still", "data-idle", "data-offscreen"]) this.el.removeAttribute(name);
    this.el.textContent = this.label;
    this.letters = [];
  }

  /** What screen readers and search engines get. Changing the word sets it again. */
  get label() { return this.#label.textContent; }
  set label(text) { this.#label.textContent = text; }

  /** Motion for every word on the page: true stops it, false allows it, "auto" follows the device. */
  static get still() { return Boing.#pageStill === "auto" ? Boing.#device() : Boing.#pageStill; }
  static set still(on) { Boing.#pageStill = on === "auto" ? on : !!on; Boing.#sync(); }
  static #device() {
    if (!Boing.#media && typeof matchMedia === "function") {
      Boing.#media = matchMedia("(prefers-reduced-motion: reduce)");
      Boing.#media.addEventListener("change", () => Boing.#sync());
    }
    return !!Boing.#media?.matches;
  }
  static #sync() {
    for (const ref of Boing.#words) {
      const word = ref.deref();
      word ? word.#follow() : Boing.#words.delete(ref);
    }
  }
  #wantsStill() { return this.#still === "auto" ? Boing.still : !!this.#still; }
  #follow() {
    const on = this.#wantsStill();
    if (this.#gone || on === this.still) return;
    this.el.toggleAttribute("data-still", on);
    if (on) this.#finish();
  }

  // Checks some text. With the fallback option, text the font can't show is kept whole instead of being an error.
  #read(text) {
    const label = String(text ?? "").trim();
    try { return { word: Boing.#clean(text), label, plain: false }; }
    catch (error) {
      if (!this.#fallback || !(error instanceof RangeError || text === "")) throw error;
      if (text) console.warn(`${error.message} Showing it as still text instead.`);
      return { word: text.toUpperCase(), label, plain: true };
    }
  }
  #take({ word, label, plain }) { this.word = word; this.#plain = plain; this.label = label; }

  // Every word comes through here: lowercase becomes capitals, numbers become text, the curly quotes phones type
  // become straight ones, any white space becomes a space, and anything the font lacks is an error.
  static #clean(text) {
    if (Number.isFinite(text)) text = String(text);
    if (typeof text !== "string" || !text) throw new TypeError(`Boing needs a word, but got ${text === "" ? "an empty string" : text}.`);
    text = text.replace(/\s/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2013/g, "-");
    const bad = [...new Set(text)].filter(ch => ![...ch.toUpperCase()].every(c => Object.hasOwn(Boing.ADV, c)));
    if (bad.length) {
      const list = bad.map(ch => `"${ch}"`).join(", ");
      throw new RangeError(`Boing can't show ${list} in "${text}". Use A to Z, 0 to 9, spaces and . , : ; ' " - + / ( ) # ! ? &.`);
    }
    return text.toUpperCase();
  }

  /** Width of a word in em, for fitting it to a space. */
  static width(word) {
    word = Boing.#clean(word);
    return [...word].reduce((sum, ch, i) => sum + Boing.ADV[ch] + Boing.kern(word[i - 1], ch), 0);
  }
  static kern(a, b) { return (Boing.KERN[a]?.[b] ?? 0) / 1000; }

  #build(state = "in") {
    this.el.replaceChildren(this.#label);
    if (this.#plain) {
      const text = document.createElement("span");
      text.className = "plain";
      text.setAttribute("aria-hidden", "true");
      text.textContent = this.word;
      this.el.append(text);
      this.letters = [];
      return;
    }
    this.letters = [...this.word].map((ch, i) => {
      const slot = document.createElement("span");
      const letter = document.createElement("span");
      slot.className = "slot";
      slot.setAttribute("aria-hidden", "true");      // the label is what gets read
      letter.className = "letter";
      letter.style.setProperty("--i", i);
      letter.dataset.state = state;
      slot.append(letter);
      this.el.append(slot);
      this.#set(letter, ch);
      return letter;
    });
    this.#space();
  }

  #set(letter, ch) {
    letter.textContent = ch;
    letter.toggleAttribute("data-gap", ch === " ");
    letter.parentNode.style.setProperty("--adv", Boing.ADV[ch]);
  }
  // Kern each letter against whichever neighbor is showing right now, even mid-morph.
  #space() {
    this.letters.forEach((l, i) =>
      l.parentNode.style.setProperty("--kern", Boing.kern(this.letters[i - 1]?.textContent, l.textContent)));
  }
  get still() { return this.el.hasAttribute("data-still"); }
  set still(on) { this.#still = on; this.#follow(); }
  get idle() { return this.el.hasAttribute("data-idle"); }
  set idle(on) { if (!this.#gone) this.el.toggleAttribute("data-idle", !!on); }

  // Settle on the target word at once, whatever was in flight.
  #finish() {
    if (this.#gone) return;
    this.run++;
    if (this.#plain || this.letters.length !== this.word.length) return this.#build();
    this.letters.forEach((l, i) => { if (l.textContent !== this.word[i]) this.#set(l, this.word[i]); });
    this.#space();
  }
  enter() { this.#finish(); this.letters.forEach(l => { if (Boing.#shut(l)) l.dataset.state = "in"; }); }
  exit()  { this.#finish(); this.letters.forEach(l => { if (!Boing.#shut(l)) l.dataset.state = "out"; }); }
  static #shut(l) { return l.dataset.state === "out" || l.dataset.state === "closed"; }

  #leave(l) {
    if (Boing.#shut(l)) return;
    l.dataset.state = "out";
    return l.getAnimations().find(a => a.animationName === "boing-exit")?.finished.catch(() => {});
  }

  /**
   * Changes to another word. At the same length, each letter morphs in place and
   * letters that already match stay put. Otherwise the whole word closes and a new one opens.
   */
  async morph(word) {
    if (this.#gone) return;
    const next = this.#read(word);     // before anything moves, so a bad word leaves the old one alone
    this.#finish();
    const run = this.run;
    this.#take(next);
    word = this.word;
    if (this.#plain || word.length !== this.letters.length) {
      if (!this.still) await Promise.all(this.letters.map(l => this.#leave(l)));
      if (run === this.run) this.#build();
      return;
    }
    if (this.still) { this.enter(); return; }
    await Promise.all(this.letters.map(async (l, i) => {
      if (l.textContent === word[i] && !Boing.#shut(l)) return;
      await this.#leave(l);
      if (run !== this.run) return;
      if (word[i] === " " && l.textContent !== " ") {     // a space has no pill, so this one shrinks away
        l.setAttribute("data-gap", "");
        await Promise.all(l.getAnimations().filter(a => a.transitionProperty === "scale").map(a => a.finished)).catch(() => {});
        if (run !== this.run) return;
      }
      this.#set(l, word[i]);
      this.#space();
      l.dataset.state = "in";
    }));
  }

  /** Squashes letters near a point. Pass null to release them. */
  react(point, strength = 70) {
    const reach = parseFloat(getComputedStyle(this.el).fontSize) * .9;
    // Read every position first, then write, so the browser lays out once.
    const near = this.letters.map(l => {
      if (!point) return 0;
      const r = l.parentNode.getBoundingClientRect();
      const d = Math.hypot(point.x - (r.left + r.width / 2), (point.y - (r.top + r.height * .55)) * .6);
      return Math.max(0, 1 - d / reach) ** 1.3;
    });
    this.letters.forEach((l, i) => l.style.setProperty("--react", (near[i] * strength).toFixed(1)));
  }
}
