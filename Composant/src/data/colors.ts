export type Family = "Roses" | "Chaudes" | "Vertes" | "Froides" | "Neutres";

export type FolderColor = {
  id: string;
  name: string;
  hex: string;
  deep: string;
  soft: string;
  family: Family;
  ink: "light" | "dark";
};

export const COLORS: FolderColor[] = [
  { id: "cerise", name: "Cerise", hex: "#F5294F", deep: "#D40F38", soft: "#FFE3E9", family: "Roses", ink: "light" },
  { id: "framboise", name: "Framboise", hex: "#E11D48", deep: "#BC0F38", soft: "#FFE4E9", family: "Roses", ink: "light" },
  { id: "rose", name: "Rose", hex: "#EC4899", deep: "#CF2C83", soft: "#FCE7F3", family: "Roses", ink: "light" },
  { id: "fuchsia", name: "Fuchsia", hex: "#C026D3", deep: "#A21CAF", soft: "#FAE8FF", family: "Roses", ink: "light" },
  { id: "corail", name: "Corail", hex: "#FF6F5E", deep: "#EC4632", soft: "#FFEDE9", family: "Chaudes", ink: "dark" },
  { id: "orange", name: "Orange", hex: "#EA580C", deep: "#C2410C", soft: "#FFEDD5", family: "Chaudes", ink: "light" },
  { id: "ambre", name: "Ambre", hex: "#F5B027", deep: "#E3920A", soft: "#FEF3C7", family: "Chaudes", ink: "dark" },
  { id: "citron", name: "Citron", hex: "#E9C400", deep: "#CBA800", soft: "#FEF9C3", family: "Chaudes", ink: "dark" },
  { id: "lime", name: "Lime", hex: "#B7CE23", deep: "#94A912", soft: "#F2FBDD", family: "Chaudes", ink: "dark" },
  { id: "emeraude", name: "Émeraude", hex: "#0D9C6D", deep: "#067A54", soft: "#D1FAE5", family: "Vertes", ink: "light" },
  { id: "vert", name: "Vert", hex: "#16A34A", deep: "#12813C", soft: "#DCFCE7", family: "Vertes", ink: "light" },
  { id: "teal", name: "Teal", hex: "#0D9488", deep: "#0A756D", soft: "#CCFBF1", family: "Vertes", ink: "light" },
  { id: "cyan", name: "Cyan", hex: "#0891B2", deep: "#077692", soft: "#CFFAFE", family: "Froides", ink: "light" },
  { id: "ciel", name: "Ciel", hex: "#3B82F6", deep: "#2065D8", soft: "#DBEAFE", family: "Froides", ink: "light" },
  { id: "bleu", name: "Bleu", hex: "#2563EB", deep: "#1A4FC9", soft: "#DBEAFE", family: "Froides", ink: "light" },
  { id: "indigo", name: "Indigo", hex: "#4F46E5", deep: "#3A31C9", soft: "#E0E7FF", family: "Froides", ink: "light" },
  { id: "violet", name: "Violet", hex: "#7C3AED", deep: "#6522D6", soft: "#EDE9FE", family: "Froides", ink: "light" },
  { id: "pourpre", name: "Pourpre", hex: "#A855F7", deep: "#8C34E0", soft: "#F3E8FF", family: "Froides", ink: "light" },
  { id: "graphite", name: "Graphite", hex: "#272A33", deep: "#111318", soft: "#E7E7EA", family: "Neutres", ink: "light" },
  { id: "ardoise", name: "Ardoise", hex: "#475569", deep: "#334155", soft: "#E2E8F0", family: "Neutres", ink: "light" },
  { id: "sable", name: "Sable", hex: "#A07A56", deep: "#82603F", soft: "#F1E7DB", family: "Neutres", ink: "light" },
];

export const FAMILIES: Family[] = ["Roses", "Chaudes", "Vertes", "Froides", "Neutres"];

export function getColor(id: string): FolderColor {
  return COLORS.find((c) => c.id === id) ?? COLORS[0];
}
