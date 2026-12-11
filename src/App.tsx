import { useState, lazy, Suspense } from "react";
import { useI18n } from "./i18n/I18n";
import { SvgSprite } from "./components/Icons";
import { Header } from "./components/Header";
import { CommandPalette } from "./components/CommandPalette";
import { Hero } from "./components/Hero";
import { Metrics } from "./components/Metrics";
import { StackBand } from "./components/StackBand";
import { Projects } from "./components/Projects";
import { About, Contact, Footer, Skills } from "./components/Sections";
import { BootIntro } from "./effects/BootIntro";
import { Interactions } from "./effects/Interactions";
import { SmoothScroll } from "./effects/SmoothScroll";
const Universe = lazy(() => import("./universe/Universe").then((m) => ({ default: m.Universe })));

export default function App() {
  const { t } = useI18n();
  const [ready, setReady] = useState(false);
  const [palette, setPalette] = useState(false);
  return (
    <>
      <a className="skip-link" href="#main">{t("nav.skip")}</a>
      <SvgSprite />
      <Suspense fallback={null}><Universe /></Suspense>
      <BootIntro onDone={() => setReady(true)} />
      <Header onPalette={() => setPalette(true)} />
      <main id="main">
        <Hero ready={ready} />
        <Metrics />
        <StackBand />
        <Projects />
        <Skills />
        <About />
        <Contact />
      </main>
      <Footer />
      <SmoothScroll />
      <Interactions />
      <CommandPalette open={palette} setOpen={setPalette} />
    </>
  );
}
