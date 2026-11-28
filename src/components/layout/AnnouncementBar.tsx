import { Sparkles } from "lucide-react";

interface AnnouncementBarProps {
  text: string;
  active?: boolean;
}

export function AnnouncementBar({ text, active = true }: AnnouncementBarProps) {
  if (!active || !text.trim()) return null;

  return (
    <div className="bg-dark-forest px-4 py-2 text-center text-xs font-medium text-warm-ivory sm:text-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-muted-gold" aria-hidden="true" />
        <span>{text}</span>
      </div>
    </div>
  );
}
