import { Nav } from "../components/nav";
import { Hero } from "../components/hero";
import { FlowSection } from "../components/flow-section";
import { TimeSaving } from "../components/time-saving";
import { Faq } from "../components/faq";
import { FinalCta } from "../components/final-cta";
import { Footer } from "../components/footer";
import { useLandingMotion } from "../hooks/use-landing-motion";

export function LandingPage() {
  useLandingMotion();

  return (
    <div className="min-h-[var(--app-vh)] w-full bg-white text-[#1E2A24] antialiased">
      <Nav />
      <main>
        <Hero />
        <TimeSaving />
        <FlowSection />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
