import React from 'react';
import { cn } from '@/lib/utils';

interface MiniMapProps {
  lat: number;
  lng: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: (lat: number, lng: number) => void;
}

const MiniMap: React.FC<MiniMapProps> = ({ 
  lat, 
  lng, 
  className,
  size = 'sm',
  onClick
}) => {
  // Увеличиваем размеры мини-карты
  const sizeClasses = {
    sm: 'w-16 h-16', // было w-12 h-12
    md: 'w-20 h-20', 
    lg: 'w-24 h-24'
  };

  // Создаем статичную карту с использованием Mapbox Static API
  const mapboxToken = 'pk.eyJ1IjoiaWNyeXB0b2ZyZWFrIiwiYSI6ImNtYnhieGE4cjFhcW8ya3B1NXRreThxZXIifQ.s32qHjkFoiS-Qauyqa6REg';
  
  // Увеличиваем размеры для API и zoom уровень для лучшей детализации
  const apiSize = size === 'sm' ? '128x128@2x' : size === 'md' ? '160x160@2x' : '192x192@2x';
  const zoomLevel = 16; // Увеличиваем zoom для лучшей детализации
  
  // URL для статичной карты Mapbox с серым маркером - используем темную тему для соответствия приложению
  const staticMapUrl = `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/pin-s+6b7280(${lng},${lat})/${lng},${lat},${zoomLevel}/${apiSize}?access_token=${mapboxToken}`;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClick) {
      onClick(lat, lng);
    }
  };

  return (
    <div 
      className={cn(
        "relative rounded-xl overflow-hidden border-2 border-white/10 bg-card shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 hover:border-gray-400/50 hover:shadow-gray-400/20 animate-minimap-appear group",
        onClick && "cursor-pointer",
        sizeClasses[size],
        className
      )}
      onClick={handleClick}
      title="Нажмите чтобы показать на карте"
    >
      {/* Фоновая карта Mapbox */}
      <img
        src={staticMapUrl}
        alt="Location map"
        className="w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-90"
        style={{
          filter: 'contrast(1.1) brightness(0.9)'
        }}
        onLoad={(e) => {
          // Когда карта загружается, скрываем fallback
          const target = e.target as HTMLImageElement;
          const fallback = target.nextElementSibling as HTMLElement;
          if (fallback) {
            fallback.style.display = 'none';
          }
        }}
        onError={(e) => {
          // Если карта не загружается, показываем fallback
          const target = e.target as HTMLImageElement;
          target.style.display = 'none';
          const fallback = target.nextElementSibling as HTMLElement;
          if (fallback) {
            fallback.style.display = 'flex';
          }
        }}
      />
      
      {/* Скрываем копирайт Mapbox */}
      <div className="absolute bottom-0 right-0 w-full h-4 bg-gradient-to-t from-card to-transparent pointer-events-none"></div>
      
      {/* Fallback SVG карта если изображение не загрузилось */}
      <div className="absolute inset-0 flex items-center justify-center bg-card">
        <svg 
          viewBox="0 0 64 64" 
          className="w-full h-full opacity-40"
          fill="none"
        >
          {/* Сетка карты */}
          <defs>
            <pattern 
              id={`grid-${lat}-${lng}`}
              width="8" 
              height="8" 
              patternUnits="userSpaceOnUse"
            >
              <path 
                d="M 8 0 L 0 0 0 8" 
                fill="none" 
                stroke="rgba(255,255,255,0.1)" 
                strokeWidth="0.5"
              />
            </pattern>
            
            {/* Градиент для дорог */}
            <linearGradient id={`roadGradient-${lat}-${lng}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.2)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
            </linearGradient>
          </defs>
          
          <rect width="64" height="64" fill={`url(#grid-${lat}-${lng})`} />
          
          {/* Случайные "дороги" для имитации карты */}
          <path 
            d="M0 25 Q16 23 32 25 T64 27" 
            stroke={`url(#roadGradient-${lat}-${lng})`}
            strokeWidth="2.5" 
            fill="none"
            opacity="0.6"
          />
          <path 
            d="M0 40 Q20 38 40 40 T64 42" 
            stroke="rgba(255,255,255,0.15)" 
            strokeWidth="2" 
            fill="none"
          />
          <path 
            d="M25 0 Q23 16 25 32 T27 64" 
            stroke="rgba(255,255,255,0.1)" 
            strokeWidth="2" 
            fill="none"
          />
          
          {/* Дополнительные элементы карты */}
          <circle cx="16" cy="16" r="1.5" fill="rgba(255,255,255,0.3)" />
          <circle cx="48" cy="48" r="1.5" fill="rgba(255,255,255,0.3)" />
          <rect x="40" y="20" width="3" height="3" fill="rgba(255,255,255,0.2)" />
          <rect x="20" y="45" width="2" height="2" fill="rgba(255,255,255,0.15)" />
        </svg>
        
        {/* Центральная точка местоположения для fallback - пин маркер */}
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-6 h-6 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        </div>
      </div>
      
      {/* Градиентный оверлей для глубины */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/10 pointer-events-none"></div>
      
      {/* Глянцевый эффект */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-white/2 to-transparent pointer-events-none"></div>
      
      {/* Внешняя рамка с градиентом */}
      <div className="absolute inset-0 rounded-xl border border-white/20 pointer-events-none shadow-inner group-hover:border-gray-400/50 transition-colors duration-300"></div>
      
      {/* Hover эффект */}
      <div className="absolute inset-0 bg-white/0 group-hover:bg-gray-400/5 transition-all duration-300 rounded-xl pointer-events-none"></div>
      
      {/* Иконка увеличения при hover */}
      {onClick && (
        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="w-4 h-4 bg-black/60 rounded-full flex items-center justify-center">
            <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};

export default MiniMap;