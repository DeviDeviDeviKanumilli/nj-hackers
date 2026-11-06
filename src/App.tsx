import { SiteHeader } from "./sections/SiteHeader/SiteHeader";
import { Hero } from "./sections/Hero/Hero";
import { SiteFooter } from "./sections/SiteFooter/SiteFooter";
import { GlobalEffects } from "./sections/GlobalEffects/GlobalEffects";
import { ContentPage } from "./pages/ContentPage";
import { Photos } from "./pages/Photos";
import { getPage } from "./pages/routes";

export default function App({ path = "/" }: { path?: string }) {
  const page = getPage(path);
  const content = (
    <div className="site-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader activeHref={page.path === "/" ? "" : page.path} />
      <main id="main">
        {page.path === "/" ? <Hero /> : page.path === "/photos/" ? <Photos /> : <ContentPage page={page} />}
      </main>
      <SiteFooter />
    </div>
  );
  return page.path === "/" ? <GlobalEffects>{content}</GlobalEffects> : content;
}
