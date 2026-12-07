import type { FolderColor } from "../data/colors";

export function buildReactSnippet(
  title: string,
  count: number,
  color: FolderColor,
  radius: number,
  withMenu: boolean,
): string {
  const safeTitle = title.replace(/\\/g, "\\\\").replace(/"/g, '\\"').slice(0, 28) || "Dossier";
  return `import FolderCard from "folio/ui";

export default function SharedFolder() {
  return (
    <FolderCard
      title="${safeTitle}"
      count={${count}}
      color="${color.hex}"
      radius={${radius}}
      withMenu${withMenu ? "" : "={false}"}
    />
  );
}`;
}

export const CSS_SNIPPET = `/* FolderCard — le cœur du composant */
.folder {
  --folder-hex: #F5294F;
  --folder-deep: #D40F38;
  position: relative;
  aspect-ratio: 1.515;
  container-type: inline-size;
  transition: transform .4s ease;
}

.folder:hover {
  transform: translateY(-5px);
}

.folder-front {
  position: absolute;
  inset: 46% 0 0 0;
  background: linear-gradient(178deg, var(--folder-hex), var(--folder-deep));
  border-radius: 8px 8px 26px 26px;
}

.folder-title {
  font-size: 8.3cqw;   /* tout suit la largeur */
  font-weight: 800;
  letter-spacing: -.035em;
}`;

export const PROPS_SNIPPET = `title      string      "Shared"    Libellé du dossier
count      number      12          Nombre d'éléments
color      string      #F5294F     Teinte principale
radius     number      26          Arrondi, en pixels
withMenu   boolean     false       Menu contextuel
className  string      —           Classes CSS en plus`;
