import { useCallback, useEffect, useRef, useState } from "react";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import Playground, { type FolderSize } from "./components/Playground";
import Gallery from "./components/Gallery";
import Integration from "./components/Integration";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import { getColor, type FolderColor } from "./data/colors";
import { buildReactSnippet } from "./utils/snippet";

const DEFAULT_TITLE = "Shared";
const DEFAULT_COUNT = 12;
const DEFAULT_COLOR = "cerise";
const DEFAULT_RADIUS = 26;
const DEFAULT_SIZE: FolderSize = "md";

export default function App() {
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [colorId, setColorId] = useState(DEFAULT_COLOR);
  const [radius, setRadius] = useState(DEFAULT_RADIUS);
  const [size, setSize] = useState<FolderSize>(DEFAULT_SIZE);
  const [withMenu, setWithMenu] = useState(true);

  const [toast, setToast] = useState<{ message: string; nonce: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const color = getColor(colorId);

  const notify = useCallback((message: string) => {
    window.clearTimeout(timer.current);
    setToast({ message, nonce: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string, message: string) => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const area = document.createElement("textarea");
          area.value = text;
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          document.body.removeChild(area);
        }
        notify(message);
      } catch {
        notify("Impossible de copier automatiquement. Sélectionnez le texte à la main.");
      }
    },
    [notify],
  );

  const copyComponent = useCallback(() => {
    const snippet = buildReactSnippet(title, count, color, radius, withMenu);
    void copy(snippet, "Composant copié — il ne reste plus qu'à coller.");
  }, [copy, title, count, color, radius, withMenu]);

  const pickColor = useCallback(
    (next: FolderColor) => {
      setColorId(next.id);
      notify(`${next.name} appliqué au dossier.`);
    },
    [notify],
  );

  const reset = useCallback(() => {
    setTitle(DEFAULT_TITLE);
    setCount(DEFAULT_COUNT);
    setColorId(DEFAULT_COLOR);
    setRadius(DEFAULT_RADIUS);
    setSize(DEFAULT_SIZE);
    setWithMenu(true);
    notify("Réglages réinitialisés.");
  }, [notify]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-paper">
      <a
        href="#composant"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-xs focus:text-white"
      >
        Aller au composant
      </a>

      <Nav onCopy={copyComponent} />

      <main>
        <Hero color={color} title={title || "Dossier"} count={count} onPick={pickColor} />

        <Playground
          title={title}
          setTitle={setTitle}
          count={count}
          setCount={setCount}
          color={color}
          setColor={pickColor}
          radius={radius}
          setRadius={setRadius}
          size={size}
          setSize={setSize}
          withMenu={withMenu}
          setWithMenu={setWithMenu}
          onCopy={copy}
          onCopyComponent={copyComponent}
          onReset={reset}
          notify={notify}
        />

        <Gallery active={color} onPick={pickColor} onCopy={copy} />

        <Integration
          title={title}
          count={count}
          color={color}
          radius={radius}
          withMenu={withMenu}
          onCopy={copy}
        />

        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="hairline h-px" />
        </div>
      </main>

      <Footer onCopy={copyComponent} />

      <Toast message={toast?.message ?? null} nonce={toast?.nonce ?? 0} />
    </div>
  );
}
