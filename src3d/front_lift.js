// The front of the lift building. b is the street batch with this building's own space: x along the wall, z 0 is the wall, +z is toward the street.
export default function (b, { tenement, shopFront, closedShop, fireEscape, board, neonSign, T, TT, NEON }) {
  tenement(b, { w: 8.8, h: 18.4, col: "#8c5040", seed: 27, tower: true, trim: "#b8ab94", cornice: "#4a3a30" });
  closedShop(b, 8.8, "NO CREDIT NO PROBLEM", { bg: "#2a5a34", sub: "ACTUALLY, BIG PROBLEM", tag: "21 MILLION", tagC: "#f7931a" });
}
