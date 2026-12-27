// The front of the gym building. b is the street batch with this building's own space: x along the wall, z 0 is the wall, +z is toward the street.
export default function (b, { tenement, shopFront, closedShop, fireEscape, board, neonSign, T, TT, NEON }) {
  tenement(b, { w: 9.2, h: 16, col: "#87523e", seed: 29, trim: "#b8ab94", cornice: "#5a2c24" });
  closedShop(b, 9.2, "GYM? MAYBE MONDAY", { bg: "#1c1c22", fg: "#ff5a3a" });
}
