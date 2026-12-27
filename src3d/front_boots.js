// The front of the boots building. b is the street batch with this building's own space: x along the wall, z 0 is the wall, +z is toward the street.
export default function (b, { tenement, shopFront, closedShop, fireEscape, board, neonSign, T, TT, NEON }) {
  tenement(b, { w: 7.2, h: 14.5, col: "#94684e", seed: 24, tower: true, trim: "#a8a090", cornice: "#4a3a30" });
  closedShop(b, 7.2, "MATTRESS KING", { bg: "#c89a1a", fg: "#1a1208", sub: "GOING OUT OF BUSINESS SINCE 1994" });
}
