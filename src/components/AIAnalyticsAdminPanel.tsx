import React from 'react';
import { useLanguage } from '@/i18n/hooks/useLanguage';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Cog } from 'lucide-react';

interface AIAnalyticsAdminPanelProps {
  isVisible?: boolean;
}

export const AIAnalyticsAdminPanel: React.FC<AIAnalyticsAdminPanelProps> = ({ isVisible = true }) => {
  const { t } = useLanguage();

  if (!isVisible) return null;

  return (
    <Card className="bg-[#1a1f24] border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Cog className="w-5 h-5" />
            AI Analytics Panel
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Секция доступа */}
          <div className="bg-[#1e242a] p-4 rounded-lg">
            <h3 className="text-white font-medium mb-3">Управление моделями</h3>
            <ul className="space-y-2 text-gray-400">
              <li>• Настройка весов рисков</li>
              <li>• Управление моделями</li>
              <li>• Мониторинг системы</li>
              <li>• Статистика использования</li>
              <li>• Логи и ошибки</li>
            </ul>
          </div>

          {/* Секция статистики */}
          <div className="bg-[#1e242a] p-4 rounded-lg">
            <h3 className="text-white font-medium mb-3">Статистика</h3>
            <div className="space-y-2">
              <div>
                <span className="text-gray-400">Статус:</span>
                <span className="ml-2 text-green-500">Активно</span>
              </div>
              <div>
                <span className="text-gray-400">Модели:</span>
                <span className="ml-2 text-blue-400">2 активны</span>
              </div>
              <div>
                <span className="text-gray-400">Запросов сегодня:</span>
                <span className="ml-2 text-white">0</span>
              </div>
            </div>
          </div>
        </div>

        <Button 
          className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white"
          onClick={() => {/* TODO: Implement navigation */}}
        >
          <Cog className="w-5 h-5 mr-2" />
          Открыть панель AI-аналитики
        </Button>
      </CardContent>
    </Card>
  );
}; 