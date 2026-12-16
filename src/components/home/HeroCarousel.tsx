"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/types/ecommerce";

interface CarouselSlide {
  src: string;
  alt: string;
}

type SlideDirection = 1 | -1;

const FALLBACK_SLIDES: CarouselSlide[] = [
  {
    src: "/images/home-carousel/family-cooking.jpeg",
    alt: "Mother preparing a wholesome Dr. Milletz mix while her daughter enjoys breakfast",
  },
  {
    src: "/images/home-carousel/millets-grains.jpeg",
    alt: "Millets, traditional rice, cereals, pulses, nuts, and seeds",
  },
  {
    src: "/images/home-carousel/shero-health-mix.jpeg",
    alt: "Shero Health Mix made with 36 natural ingredients",
  },
  {
    src: "/images/home-carousel/family-loved.jpeg",
    alt: "A mother and daughter enjoying a Dr. Milletz health drink together",
  },
];

export function HeroCarousel({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<SlideDirection>(1);
  const shouldReduceMotion = useReducedMotion();
  const uploadedSlides = banners.flatMap((banner) =>
    banner.image_url
      ? [
          {
            src: banner.image_url,
            alt: banner.title || "Dr. Milletz featured image",
          },
        ]
      : []
  );
  const slides = uploadedSlides.length > 0 ? uploadedSlides : FALLBACK_SLIDES;
  const slideCount = slides.length;
  const activeIndex = index % slideCount;
  const slideVariants = {
    enter: (slideDirection: SlideDirection) => ({
      x: shouldReduceMotion ? 0 : `${slideDirection * 100}%`,
    }),
    center: { x: 0 },
    exit: (slideDirection: SlideDirection) => ({
      x: shouldReduceMotion ? 0 : `${slideDirection * -100}%`,
    }),
  };

  useEffect(() => {
    if (slideCount < 2) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndex((current) => (current + 1) % slideCount);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slideCount]);

  function showPrevious() {
    setDirection(-1);
    setIndex((current) => (current - 1 + slideCount) % slideCount);
  }

  function showNext() {
    setDirection(1);
    setIndex((current) => (current + 1) % slideCount);
  }

  function showSlide(slideIndex: number) {
    const forwardDistance = (slideIndex - activeIndex + slideCount) % slideCount;
    const backwardDistance = (activeIndex - slideIndex + slideCount) % slideCount;
    setDirection(forwardDistance <= backwardDistance ? 1 : -1);
    setIndex(slideIndex);
  }

  const activeSlide = slides[activeIndex];

  return (
    <section
      aria-label="Featured Dr. Milletz images"
      aria-roledescription="carousel"
      className="relative w-full overflow-hidden bg-dark-forest"
    >
      <div className="relative aspect-[2/1] w-full sm:aspect-[16/7] lg:aspect-auto lg:h-[75vh]">
        <div className="pointer-events-none absolute inset-0 z-[5] bg-[linear-gradient(90deg,rgba(9,31,23,0.26),transparent_28%,transparent_72%,rgba(9,31,23,0.18)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-24 bg-[linear-gradient(180deg,transparent,rgba(9,31,23,0.38))]" />
        <AnimatePresence mode="sync" initial={false} custom={direction}>
          <motion.div
            key={`${activeSlide.src}-${activeIndex}`}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <motion.div
              initial={{ scale: shouldReduceMotion ? 1 : 1.08 }}
              animate={{ scale: 1 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.9,
                ease: "easeOut",
              }}
              className="absolute inset-0"
            >
              <Image
                src={activeSlide.src}
                alt={activeSlide.alt}
                fill
                preload={activeIndex === 0}
                sizes="100vw"
                className="object-cover"
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {slideCount > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={showPrevious}
              className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-dark-green/65 p-2.5 text-white transition-colors hover:bg-dark-green/90 sm:left-6 sm:p-3"
            >
              <ChevronLeft
                aria-hidden="true"
                className="h-5 w-5 sm:h-6 sm:w-6"
              />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={showNext}
              className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-dark-green/65 p-2.5 text-white transition-colors hover:bg-dark-green/90 sm:right-6 sm:p-3"
            >
              <ChevronRight
                aria-hidden="true"
                className="h-5 w-5 sm:h-6 sm:w-6"
              />
            </button>
          </>
        )}

        {slideCount > 1 && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center gap-2 p-4">
            {slides.map((slide, slideIndex) => (
              <button
                key={`${slide.src}-${slideIndex}`}
                type="button"
                aria-label={`Show image ${slideIndex + 1} of ${slideCount}`}
                aria-current={slideIndex === activeIndex}
                onClick={() => showSlide(slideIndex)}
                className={`h-2.5 rounded-full border border-white/80 shadow-sm transition-all ${
                  slideIndex === activeIndex
                    ? "w-7 bg-white"
                    : "w-2.5 bg-white/55 hover:bg-white/85"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
