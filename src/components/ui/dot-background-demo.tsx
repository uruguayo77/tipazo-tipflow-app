import { cn } from "@/lib/utils";
import React from "react";

// Цвет точек — белый
const DOT_COLOR = "#fff";
const BG_COLOR = "#1e2327";

export default function DotBackgroundDemo({ children, className }: { children?: React.ReactNode, className?: string }) {
  return (
    <div className={cn("relative flex h-full min-h-screen w-full items-center justify-center", className, "bg-["+BG_COLOR+"]")}> 
      <div
        className={cn(
          "absolute inset-0",
          "[background-size:20px_20px]",
          `[background-image:radial-gradient(${DOT_COLOR}_1px,transparent_1px)]`,
        )}
      />
      {/* Radial gradient mask только с прозрачностью */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]"></div>
      <div className="relative z-20 flex flex-col items-center justify-center w-full h-full">
        {children}
      </div>
    </div>
  );
} 