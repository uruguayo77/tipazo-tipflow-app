import React from 'react';
import { cn } from '@/lib/utils';

interface SemipolarSpinnerProps {
  size?: number;
  color?: string;
  className?: string;
}

export const SemipolarSpinner: React.FC<SemipolarSpinnerProps> = ({
  size = 65,
  color = '#ff1d5e',
  className
}) => {
  const rings = Array(5).fill(null);

  return (
    <div 
      className={cn("relative", className)}
      style={{
        height: size,
        width: size
      }}
    >
      {rings.map((_, index) => (
        <div
          key={index}
          className="absolute rounded-full"
          style={{
            height: `calc(${size}px - ${size}px * 0.2 * ${index})`,
            width: `calc(${size}px - ${size}px * 0.2 * ${index})`,
            top: `calc(${size}px * 0.1 * ${index})`,
            left: `calc(${size}px * 0.1 * ${index})`,
            border: `calc(${size}px * 0.05) solid transparent`,
            borderTopColor: color,
            borderLeftColor: color,
            animation: 'semipolar-spinner-animation 2s infinite',
            animationDelay: `calc(2000ms * 0.1 * ${4 - index})`,
            zIndex: 5 - index
          }}
        />
      ))}
    </div>
  );
}; 