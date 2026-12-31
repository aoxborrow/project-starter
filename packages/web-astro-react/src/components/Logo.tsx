import { LogoMark } from '@/components/icons/LogoMark';
import { cn } from '@/lib/utils';

// the logo: the mark in the brand's color and the name beside it. The font size sets the size
// of both, so a class such as text-2xl is all a use of it needs
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[0.35em] font-semibold tracking-tight text-foreground',
        className
      )}
    >
      <LogoMark className="size-[1.15em] shrink-0 text-primary" />
      new-project
    </span>
  );
}
