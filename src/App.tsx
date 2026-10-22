import { SiteHeader } from "./sections/SiteHeader/SiteHeader";
import { Hero } from "./sections/Hero/Hero";
import { Marquee } from "./sections/Marquee/Marquee";
import { Why } from "./sections/Why/Why";
import { MadeInNJ } from "./sections/MadeInNJ/MadeInNJ";
import { HowItWorks } from "./sections/HowItWorks/HowItWorks";
import { GetInvolved } from "./sections/GetInvolved/GetInvolved";
import { Faq } from "./sections/Faq/Faq";
import { Closing } from "./sections/Closing/Closing";
import { SiteFooter } from "./sections/SiteFooter/SiteFooter";
import { GlobalEffects } from "./sections/GlobalEffects/GlobalEffects";

export default function App() {
  return (
    <GlobalEffects>
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <Marquee />
        <Why />
        <MadeInNJ />
        <HowItWorks />
        <GetInvolved />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
    </GlobalEffects>
  );
}
