import Image from "next/image";

interface BrandLogoProps {
  variant?: "compact" | "hero";
  priority?: boolean;
  className?: string;
}

/**
 * Renders the official Dr. Milletz logo inside a framed badge so the white
 * artwork remains crisp across both dark green and warm ivory surfaces.
 */
export function BrandLogo({
  variant = "compact",
  priority = false,
  className = "",
}: BrandLogoProps) {
  const isHero = variant === "hero";

  return (
    <span
      className={`inline-flex items-center justify-center bg-white transition-shadow ${
        isHero
          ? "rounded-2xl px-6 py-4 shadow-sm ring-1 ring-beige-border sm:px-8 sm:py-5"
          : "rounded-lg px-2.5 py-1 shadow-sm ring-1 ring-muted-gold/35"
      } ${className}`}
    >
      <Image
        src="/images/dr-milletz-logo.jpg"
        alt="Dr. Milletz — Gift From Mother Nature"
        width={1024}
        height={584}
        loading={priority ? "eager" : "lazy"}
        className={
          isHero
            ? "h-24 w-auto object-contain sm:h-32 md:h-36"
            : "h-9 w-auto object-contain sm:h-11"
        }
      />
    </span>
  );
}
