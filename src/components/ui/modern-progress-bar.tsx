import React from 'react';

interface ModernProgressBarProps {
  value: number; // от 0 до 100
  label?: string;
  showValue?: boolean;
  showLabel?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'level' | 'premium';
  animated?: boolean;
}

const ModernProgressBar: React.FC<ModernProgressBarProps> = ({
  value,
  label,
  showValue = true,
  showLabel = true,
  className = '',
  size = 'md',
  variant = 'default',
  animated = true
}) => {
  // Ограничиваем значение от 0 до 100
  const normalizedValue = Math.min(Math.max(value, 0), 100);
  
  // Размеры для разных вариантов
  const sizeClasses = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4'
  };

  // Градиенты для разных вариантов
  const gradients = {
    default: 'from-pink-500 via-red-500 to-orange-500',
    level: 'from-purple-500 via-pink-500 to-orange-500',
    premium: 'from-yellow-400 via-orange-500 to-red-500'
  };

  // Цвета треков для разных вариантов
  const trackColors = {
    default: 'bg-gray-700/50',
    level: 'bg-gray-700/60',
    premium: 'bg-yellow-900/20'
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Заголовок и значение */}
      {(showLabel || showValue) && (
        <div className="flex justify-between items-center mb-2">
          {showLabel && label && (
            <span className="text-sm font-medium text-gray-300">
              {label}
            </span>
          )}
          {showValue && (
            <span className="text-sm font-semibold text-gray-200">
              {Math.round(normalizedValue)}%
            </span>
          )}
        </div>
      )}

      {/* Progress Bar Container */}
      <div className={`
        relative w-full rounded-full overflow-hidden ${sizeClasses[size]}
        ${trackColors[variant]}
        border border-gray-600/30
        shadow-inner
      `}>
        {/* Background Track */}
        <div className="absolute inset-0 bg-gradient-to-r from-gray-800/50 to-gray-700/50" />
        
        {/* Progress Fill */}
        <div 
          className={`
            absolute top-0 left-0 h-full rounded-full
            bg-gradient-to-r ${gradients[variant]}
            transition-all duration-1000 ease-out
            ${animated ? 'animate-in slide-in-from-left' : ''}
            shadow-lg
          `}
          style={{ 
            width: `${normalizedValue}%`,
            boxShadow: variant === 'premium' 
              ? '0 0 20px rgba(251, 191, 36, 0.4)' 
              : '0 0 15px rgba(236, 72, 153, 0.3)'
          }}
        />
        
        {/* Shimmer Effect */}
        {animated && normalizedValue > 0 && (
          <div 
            className="absolute top-0 left-0 h-full rounded-full animate-pulse"
            style={{ width: `${normalizedValue}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
          </div>
        )}
        
        {/* Glow Effect */}
        {variant === 'premium' && normalizedValue > 0 && (
          <div 
            className="absolute top-0 left-0 h-full rounded-full blur-sm opacity-60"
            style={{ width: `${normalizedValue}%` }}
          >
            <div className="w-full h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full" />
          </div>
        )}
      </div>

      {/* Дополнительная информация для больших размеров */}
      {size === 'lg' && normalizedValue < 100 && (
        <div className="mt-2 text-xs text-gray-400 text-center">
          {100 - normalizedValue}% remaining
        </div>
      )}
    </div>
  );
};

export default ModernProgressBar; 