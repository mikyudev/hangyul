import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export function useLandingMotion() {
  useLayoutEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      return;
    }

    let lenis: Lenis | null = null;
    let raf: ((time: number) => void) | null = null;

    lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.86,
    });

    lenis.on("scroll", ScrollTrigger.update);
    raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const context = gsap.context(() => {
      gsap.set("[data-hero-reveal], [data-trust-tabs], [data-hero-showcase]", {
        autoAlpha: 0,
      });

      const heroTimeline = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      heroTimeline
        .fromTo(
          "[data-nav]",
          { y: -22, autoAlpha: 0, scale: 0.98 },
          { y: 0, autoAlpha: 1, scale: 1, duration: 0.72 }
        )
        .fromTo(
          "[data-hero-reveal]",
          { y: 28, autoAlpha: 0, filter: "blur(10px)" },
          { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.82, stagger: 0.08 },
          "-=0.36"
        )
        .fromTo(
          "[data-trust-tabs]",
          { y: -18, autoAlpha: 0, scale: 0.96 },
          { y: 0, autoAlpha: 1, scale: 1, duration: 0.72 },
          "-=0.34"
        )
        .fromTo(
          "[data-hero-showcase]",
          { y: 52, autoAlpha: 0, scale: 0.965, filter: "blur(12px)" },
          { y: 0, autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1 },
          "-=0.5"
        );

      gsap.to("[data-hero-parallax]", {
        yPercent: 12,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-preview-shell]",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to("[data-depth-layer]", {
        y: -34,
        ease: "none",
        stagger: 0.08,
        scrollTrigger: {
          trigger: "[data-preview-shell]",
          start: "top 72%",
          end: "bottom 20%",
          scrub: true,
        },
      });

      gsap.to("[data-trust-tabs]", {
        y: 10,
        scale: 0.99,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-preview-shell]",
          start: "top 70%",
          end: "bottom 45%",
          scrub: 0.45,
        },
      });

      gsap.utils.toArray<HTMLElement>("[data-section-reveal]").forEach((section) => {
        const heading = section.querySelector("[data-section-heading]");
        const items = section.querySelectorAll("[data-reveal-item]");

        if (heading) {
          gsap.fromTo(
            heading,
            { y: 28, autoAlpha: 0, filter: "blur(8px)" },
            {
              y: 0,
              autoAlpha: 1,
              filter: "blur(0px)",
              duration: 0.76,
              ease: "power3.out",
              scrollTrigger: {
                trigger: section,
                start: "top 78%",
              },
            }
          );
        }

        if (items.length) {
          gsap.fromTo(
            items,
            { y: 34, autoAlpha: 0, scale: 0.985 },
            {
              y: 0,
              autoAlpha: 1,
              scale: 1,
              duration: 0.72,
              stagger: 0.07,
              ease: "power3.out",
              scrollTrigger: {
                trigger: section,
                start: "top 72%",
              },
            }
          );
        }
      });
    });

    ScrollTrigger.refresh();

    return () => {
      context.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      if (raf) {
        gsap.ticker.remove(raf);
      }
      lenis?.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, []);
}
