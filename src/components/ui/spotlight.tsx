"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export const Spotlight = ({
  className = "",
  fill = "white",
}: {
  className?: string;
  fill?: string;
}) => {
  const divRef = useRef<HTMLDivElement>(null);
  const [mousePosition, setMousePosition] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!divRef.current) return;

      const div = divRef.current;
      const rect = div.getBoundingClientRect();

      setMousePosition({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };

    divRef.current?.addEventListener("mousemove", handleMouseMove);

    return () => {
      divRef.current?.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <div ref={divRef} className={`relative ${className}`}>
      <motion.div
        className="pointer-events-none absolute inset-0"
        animate={{
          background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, ${fill}, transparent 40%)`,
        }}
      />
    </div>
  );
}; 