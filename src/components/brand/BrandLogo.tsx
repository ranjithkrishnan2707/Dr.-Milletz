import Image from "next/image";

interface BrandLogoProps {
  variant?: "compact" | "header" | "hero";
  priority?: boolean;
  className?: string;
}

/** Renders the transparent Dr. Milletz logo at the selected display size. */
export function BrandLogo({
  variant = "compact",
  priority = false,
  className = "",
}: BrandLogoProps) {
  const isHero = variant === "hero";
  const isHeader = variant === "header";

  return (
    <span
      className={`inline-flex items-center justify-center ${className}`}
    >
      <Image
        src="/images/dr-milletz-logo.png"
        alt="Dr. Milletz — Gift From Mother Nature"
        width={2048}
        height={1169}
        quality={75}
        sizes={
          isHero
            ? "(max-width: 640px) 168px, (max-width: 768px) 224px, 252px"
            : isHeader
              ? "(max-width: 640px) 63px, 70px"
            : "(max-width: 640px) 77px, 98px"
        }
        loading={priority ? "eager" : "lazy"}
        className={
          isHero
            ? "h-24 w-auto object-contain sm:h-32 md:h-36"
            : isHeader
              ? "h-9 w-auto object-contain sm:h-10"
              : "h-11 w-auto object-contain sm:h-14"
        }
      />
    </span>
  );
}
