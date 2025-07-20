import React from 'react';
import { Badge } from '@/components/ui/badge';
import ModernProgressBar from '@/components/ui/modern-progress-bar';
import { LevelInfo } from '@/services/xpService';
import { useLanguage } from '@/contexts/LanguageContext';

interface UserLevelBadgeProps {
  levelInfo: LevelInfo;
  currentXP: number;
  progress: {
    currentLevelXP: number;
    nextLevelXP: number;
    progress: number;
    isMaxLevel: boolean;
  };
  size?: 'sm' | 'md' | 'lg';
  showProgress?: boolean;
  showXP?: boolean;
  className?: string;
}

const UserLevelBadge: React.FC<UserLevelBadgeProps> = ({
  levelInfo,
  currentXP,
  progress,
  size = 'md',
  showProgress = true,
  showXP = true,
  className = ''
}) => {
  const { t } = useLanguage();
  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2'
  };

  const getGradientClass = (level: number): string => {
    // Расширенная цветовая схема для всех уровней
    if (level >= 18) return 'bg-gradient-to-r from-purple-600 to-pink-600'; // Эксперт+
    if (level >= 15) return 'bg-gradient-to-r from-yellow-600 to-orange-600'; // Ветеран+
    if (level >= 12) return 'bg-gradient-to-r from-blue-600 to-indigo-600'; // Умелый+
    if (level >= 9) return 'bg-gradient-to-r from-green-600 to-emerald-600'; // Постоянный+
    if (level >= 6) return 'bg-gradient-to-r from-red-500 to-red-600'; // Командир+
    if (level >= 4) return 'bg-gradient-to-r from-purple-500 to-purple-600'; // Страж+
    if (level >= 3) return 'bg-gradient-to-r from-green-500 to-green-600'; // Гражданин+
    if (level >= 2) return 'bg-gradient-to-r from-blue-500 to-blue-600'; // Репортер
    return 'bg-gradient-to-r from-gray-500 to-gray-600'; // Наблюдатель
  };

  const getLevelName = (levelName: string): string => {
    // Расширенный маппинг названий уровней
    const levelKeyMap: { [key: string]: string } = {
      'Observador': 'observador',
      'Reportero': 'reportero', 
      'Radar Ciudadano': 'radarCiudadano',
      'Vigilante': 'vigilante',
      'Patrullero': 'patrullero',
      'Comandante': 'comandante',
      'Ayudante': 'ayudante',
      'Participante': 'participante',
      'Constante': 'constante',
      'Activo': 'activo',
      'Conocedor': 'conocedor',
      'Hábil': 'habil',
      'Avanzado': 'avanzado',
      'Experimentado': 'experimentado',
      'Veterano': 'veterano',
      'Especialista': 'especialista',
      'Profesional': 'profesional',
      'Experto': 'experto',
      'Maestro': 'maestro',
      'Leyenda': 'leyenda'
    };
    
    const levelKey = levelKeyMap[levelName];
    return levelKey ? t(levelKey) : levelName;
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Бейдж уровня */}
      <Badge 
        className={`
          ${getGradientClass(levelInfo.level)} 
          ${sizeClasses[size]} 
          text-white border-0 font-semibold shadow-lg
          hover:shadow-xl transition-all duration-200
        `}
      >
        <span className="mr-1">{levelInfo.emoji}</span>
        {size === 'lg' ? (
          <span>Nivel {levelInfo.level} - {getLevelName(levelInfo.name)}</span>
        ) : (
          <span>Lvl {levelInfo.level}</span>
        )}
      </Badge>

      {/* XP информация */}
      {showXP && (
        <div className="text-center">
          <div className="text-sm text-gray-400">
            {currentXP.toLocaleString()} XP
            {!progress.isMaxLevel && (
              <span className="text-gray-500">
                {' '} / {(levelInfo.minXP + progress.nextLevelXP).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Прогресс-бар до следующего уровня - показываем всегда */}
      {showProgress && (
        <div className="space-y-1">
          {!progress.isMaxLevel ? (
            <>
              <ModernProgressBar
                value={progress.progress}
                label={`Level ${levelInfo.level + 1} Progress`}
                showValue={true}
                showLabel={false}
                size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'}
                variant="level"
                animated={true}
                className="mb-2"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>
                  {Math.max(0, progress.currentLevelXP)}/{progress.nextLevelXP} XP
                </span>
                <span>
                  {Math.round(progress.progress)}%
                </span>
              </div>
              {size === 'lg' && (
                <div className="text-xs text-center text-gray-400">
                  {progress.nextLevelXP - progress.currentLevelXP} XP {t('toNextLevel')}
                </div>
              )}
            </>
          ) : (
            /* Для максимального уровня показываем полный прогресс-бар */
            <>
              <ModernProgressBar
                value={100}
                label="Max Level Achieved!"
                showValue={false}
                showLabel={false}
                size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'}
                variant="premium"
                animated={true}
                className="mb-2"
              />
              <div className="text-center">
                <div className="text-xs text-yellow-400 font-semibold">
                  🌟 {t('maxLevelReached')} 🌟
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  {currentXP.toLocaleString()} XP total
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default UserLevelBadge; 