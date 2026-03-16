import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
  size?: "sm" | "md" | "lg" | "xl"
  showText?: boolean
  showSubtext?: boolean
  subtextContent?: string
}

export function Logo({
  className,
  size = "md",
  showText = true,
  showSubtext = false,
  subtextContent = "Your career comeback starts here",
}: LogoProps) {
  const sizes = {
    sm: {
      container: "h-7 w-7 rounded-lg",
      icon: "14",
      text: "text-sm",
      gap: "gap-2"
    },
    md: {
      container: "h-8 w-8 rounded-lg",
      icon: "16",
      text: "text-base",
      gap: "gap-2.5"
    },
    lg: {
      container: "h-9 w-9 rounded-xl",
      icon: "18",
      text: "text-xl",
      gap: "gap-2.5"
    },
    xl: {
      container: "h-11 w-11 rounded-xl",
      icon: "22",
      text: "text-2xl",
      gap: "gap-3"
    }
  }

  const currentSize = sizes[size]

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className={cn("flex items-center", currentSize.gap)}>
        <div className={cn(
          "flex shrink-0 items-center justify-center bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] shadow",
          currentSize.container
        )}>
          <svg width={currentSize.icon} height={currentSize.icon} viewBox="0 0 24 24" fill="none" className="text-white">
            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        {showText && (
          <span className={cn(
            "font-bold tracking-tight text-[oklch(0.2_0.05_280)]",
            currentSize.text
          )}>
            ReEntry
          </span>
        )}
      </div>
      {showSubtext && (
        <p className="text-sm text-[oklch(0.55_0.03_280)] font-medium">
          {subtextContent}
        </p>
      )}
    </div>
  )
}
