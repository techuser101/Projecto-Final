import { DependencyList, MutableRefObject, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const useLuxuryMotion = <T extends HTMLElement>(
  scopeRef: MutableRefObject<T | null>,
  dependencies: DependencyList = [],
) => {
  useEffect(() => {
    if (!scopeRef.current) {
      return;
    }

    const cleanupCallbacks: Array<() => void> = [];

    const ctx = gsap.context(() => {
      const revealTargets = gsap.utils.toArray<HTMLElement>("[data-animate]");

      revealTargets.forEach((element, index) => {
        gsap.fromTo(
          element,
          { opacity: 0, y: 28, filter: "blur(10px)" },
          {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.95,
            delay: index * 0.04,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 90%",
              once: true,
            },
          },
        );
      });

      const hoverCards = gsap.utils.toArray<HTMLElement>("[data-hover-card]");
      hoverCards.forEach((element) => {
        const enter = () => {
          gsap.to(element, {
            y: -6,
            scale: 1.01,
            duration: 0.55,
            ease: "power3.out",
          });
        };

        const leave = () => {
          gsap.to(element, {
            y: 0,
            scale: 1,
            duration: 0.72,
            ease: "power3.out",
          });
        };

        element.addEventListener("mouseenter", enter);
        element.addEventListener("mouseleave", leave);

        cleanupCallbacks.push(() => {
          element.removeEventListener("mouseenter", enter);
          element.removeEventListener("mouseleave", leave);
        });
      });

      const hoverButtons = gsap.utils.toArray<HTMLElement>("[data-hover-button]");
      hoverButtons.forEach((element) => {
        const buttonX = gsap.quickTo(element, "x", { duration: 0.35, ease: "power3.out" });
        const buttonY = gsap.quickTo(element, "y", { duration: 0.35, ease: "power3.out" });
        const island = element.querySelector<HTMLElement>("[data-button-island]");
        const islandX = island ? gsap.quickTo(island, "x", { duration: 0.32, ease: "power3.out" }) : null;
        const islandY = island ? gsap.quickTo(island, "y", { duration: 0.32, ease: "power3.out" }) : null;

        const handleMove = (event: MouseEvent) => {
          const bounds = element.getBoundingClientRect();
          const x = (event.clientX - bounds.left - bounds.width / 2) / bounds.width;
          const y = (event.clientY - bounds.top - bounds.height / 2) / bounds.height;

          buttonX(x * 7);
          buttonY(y * 4);

          islandX?.(x * 14);
          islandY?.(y * 10);
        };

        const handleEnter = () => {
          gsap.to(element, {
            scale: 1.01,
            duration: 0.45,
            ease: "power3.out",
          });

          if (island) {
            gsap.to(island, {
              scale: 1.06,
              duration: 0.45,
              ease: "power3.out",
            });
          }
        };

        const handleLeave = () => {
          buttonX(0);
          buttonY(0);
          islandX?.(0);
          islandY?.(0);

          gsap.to(element, {
            scale: 1,
            duration: 0.6,
            ease: "power3.out",
          });

          if (island) {
            gsap.to(island, {
              scale: 1,
              duration: 0.6,
              ease: "power3.out",
            });
          }
        };

        const handlePress = () => {
          gsap.to(element, {
            scale: 0.985,
            duration: 0.16,
            ease: "power2.out",
          });
        };

        const handleRelease = () => {
          gsap.to(element, {
            scale: 1.01,
            duration: 0.2,
            ease: "power2.out",
          });
        };

        element.addEventListener("mousemove", handleMove);
        element.addEventListener("mouseenter", handleEnter);
        element.addEventListener("mouseleave", handleLeave);
        element.addEventListener("mousedown", handlePress);
        element.addEventListener("mouseup", handleRelease);

        cleanupCallbacks.push(() => {
          element.removeEventListener("mousemove", handleMove);
          element.removeEventListener("mouseenter", handleEnter);
          element.removeEventListener("mouseleave", handleLeave);
          element.removeEventListener("mousedown", handlePress);
          element.removeEventListener("mouseup", handleRelease);
        });
      });
    }, [scopeRef]);

    return () => {
      cleanupCallbacks.forEach((callback) => callback());
      ctx.revert();
    };
  }, [...dependencies]);
};
