import { SiteHeader } from "./sections/SiteHeader/SiteHeader";
import { Hero } from "./sections/Hero/Hero";
import { HomeBands } from "./sections/Home/HomeBands";
import { SiteFooter } from "./sections/SiteFooter/SiteFooter";
import { ContentPage } from "./pages/ContentPage";
import { Photos } from "./pages/Photos";
import { getPage } from "./pages/routes";
import { useTheme } from "./lib/useTheme";

export default function App({ path = "/" }: { path?: string }) {
  const page = getPage(path);
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const content = (
    <div className="site-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader activeHref={page.path === "/" ? "" : page.path} dark={dark} onThemeChange={theme ? toggleTheme : undefined} />
      <main id="main">
        {page.path === "/" ? <><Hero dark={dark} /><HomeBands dark={dark} /></> : page.path === "/photos/" ? <Photos /> : <ContentPage page={page} />}
      </main>
      <SiteFooter />
    </div>
  );
  return content;
}
