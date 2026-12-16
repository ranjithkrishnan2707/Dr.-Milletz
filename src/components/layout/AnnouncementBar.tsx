import { Sparkles } from "lucide-react";

interface AnnouncementBarProps {
  text: string;
  active?: boolean;
}

export function AnnouncementBar({ text, active = true }: AnnouncementBarProps) {
  if (!active || !text.trim()) return null;

  return (
    <div className="premium-announcement px-3 py-1.5 text-center text-[11px] leading-4 font-medium text-warm-ivory sm:px-4 sm:py-2 sm:text-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-1.5 sm:gap-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-muted-gold" aria-hidden="true" />
        <span>{text}</span>
      </div>
    </div>
  );
}
