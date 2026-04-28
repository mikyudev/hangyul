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

      gsap.to("[data-hero-copy]", {
        y: -46,
        autoAlpha: 0,
        filter: "blur(8px)",
        ease: "none",
        scrollTrigger: {
          trigger: "[data-preview-shell]",
          start: "top 86%",
          end: "top 36%",
          scrub: 0.7,
        },
      });

      gsap.to("[data-hero-showcase]", {
        y: -22,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-preview-shell]",
          start: "top 82%",
          end: "bottom 42%",
          scrub: 0.6,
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

      gsap.utils.toArray<HTMLElement>("[data-flow-group]").forEach((group) => {
        const cards = group.querySelectorAll<HTMLElement>("[data-flow-card]");
        const groupId = group.dataset.flowGroup;

        if (!cards.length) {
          return;
        }

        const fromVars =
          groupId === "setup"
            ? { x: -42, y: 0, scale: 1, autoAlpha: 0, filter: "blur(8px)" }
            : groupId === "processing"
              ? { x: 0, y: 18, scale: 0.88, autoAlpha: 0, filter: "blur(10px)" }
              : { x: 0, y: 46, scale: 0.96, autoAlpha: 0, filter: "blur(8px)" };

        gsap.fromTo(
          cards,
          fromVars,
          {
            x: 0,
            y: 0,
            scale: 1,
            autoAlpha: 1,
            filter: "blur(0px)",
            duration: groupId === "processing" ? 0.82 : 0.68,
            stagger: groupId === "output" ? 0.12 : 0.06,
            ease: groupId === "processing" ? "back.out(1.35)" : "power3.out",
            scrollTrigger: {
              trigger: group,
              start: "top 76%",
            },
          }
        );
      });

      gsap.to("[data-ai-card]", {
        boxShadow:
          "0 0 0 1px rgba(127,166,143,0.34), 0 18px 52px -28px rgba(79,122,106,0.72)",
        duration: 1.18,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        scrollTrigger: {
          trigger: '[data-flow-group="processing"]',
          start: "top 78%",
          toggleActions: "play pause resume pause",
        },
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
