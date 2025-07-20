
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { AIAnalyticsService } from '@/services/aiAnalyticsService';
import { Brain, MapPin, Clock, Cloud, Users, Zap, TrendingUp } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { SemipolarSpinner } from '@/components/ui/semipolar-spinner';

interface AIAnalysisPanelProps {
  userLocation: { lat: number; lng: number } | null;
  isVisible: boolean;
  onToggle: () => void;
}

const AIAnalysisPanel: React.FC<AIAnalysisPanelProps> = ({
  userLocation,
  isVisible,
  onToggle
}) => {
  const { t } = useLanguage();
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [aiService] = useState(() => AIAnalyticsService.getInstance());

  useEffect(() => {
    if (userLocation && isVisible) {
      performAnalysis();
    }
  }, [userLocation, isVisible]);

  const performAnalysis = async () => {
    if (!userLocation) return;
    
    setIsLoading(true);
    try {
      await aiService.initialize();
      
      // Собираем контекстные факторы
      const contextualFactors = [
        {
          type: 'weather' as const,
          value: 'clear', // В реальном приложении получаем из API погоды
          weight: 1.0,
          timestamp: new Date()
        },
        {
          type: 'time' as const,
          value: new Date().getHours(),
          weight: 1.2,
          timestamp: new Date()
        },
        {
          type: 'crowdDensity' as const,
          value: 'medium', // В реальном приложении анализируем по датчикам
          weight: 1.1,
          timestamp: new Date()
        }
      ];

      const result = await aiService.analyzeContextualFactors(userLocation, contextualFactors);
      setAnalysis(result);
      
    } catch (error) {
      console.error('Ошибка ИИ анализа:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRiskColor = (score: number) => {
    if (score < 0.3) return 'text-green-500';
    if (score < 0.6) return 'text-yellow-500';
    if (score < 0.8) return 'text-orange-500';
    return 'text-red-500';
  };

  const getRiskLevel = (score: number) => {
    if (score < 0.3) return 'Низкий';
    if (score < 0.6) return 'Умеренный';
    if (score < 0.8) return 'Высокий';
    return 'Критический';
  };

  if (!isVisible) {
    return (
      <Button
        onClick={onToggle}
        className="fixed bottom-24 right-4 z-40 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg"
      >
        <Brain className="w-6 h-6" />
      </Button>
    );
  }

  return (
    <div className="fixed bottom-24 right-4 left-4 z-40 max-w-md mx-auto">
      <Card className="bg-card/95 backdrop-blur-sm border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center text-lg">
              <Brain className="w-5 h-5 mr-2 text-blue-400" />
              ИИ Анализ Безопасности
            </CardTitle>
            <Button
              onClick={onToggle}
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-white"
            >
              ✕
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="text-center py-4">
              <div className="flex justify-center mb-2">
                <SemipolarSpinner size={50} color="#3b82f6" />
              </div>
              <p className="text-gray-400 text-sm">Анализ данных...</p>
            </div>
          ) : analysis ? (
            <>
              {/* Общий уровень риска */}
              <div className="text-center space-y-2">
                <div className={`text-2xl font-bold ${getRiskColor(analysis.riskScore)}`}>
                  {Math.round(analysis.riskScore * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  Уровень риска: <span className={getRiskColor(analysis.riskScore)}>
                    {getRiskLevel(analysis.riskScore)}
                  </span>
                </div>
                <Progress 
                  value={analysis.riskScore * 100} 
                  className="h-2"
                />
                <div className="text-xs text-gray-500">
                  Точность: {Math.round(analysis.confidence * 100)}%
                </div>
              </div>

              {/* Причины риска */}
              {analysis.reasoning.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-white flex items-center">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    Факторы риска:
                  </h4>
                  <ul className="space-y-1 text-xs text-gray-300">
                    {analysis.reasoning.map((reason: string, index: number) => (
                      <li key={index} className="flex items-start">
                        <span className="w-1 h-1 bg-yellow-500 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Рекомендации */}
              {analysis.recommendations.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-white flex items-center">
                    <Zap className="w-4 h-4 mr-1" />
                    Рекомендации:
                  </h4>
                  <ul className="space-y-1 text-xs text-gray-300">
                    {analysis.recommendations.map((rec: string, index: number) => (
                      <li key={index} className="flex items-start">
                        <span className="w-1 h-1 bg-green-500 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Предсказания инцидентов */}
              {analysis.predictedIncidents.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-white">Прогноз:</h4>
                  <div className="space-y-2">
                    {analysis.predictedIncidents.map((incident: any, index: number) => (
                      <div key={index} className="flex items-center justify-between text-xs">
                        <span className="text-gray-300">
                          {incident.type === 'theft' ? 'Кража' : 'Подозрительная активность'}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {Math.round(incident.probability * 100)}% в течение {incident.timeframe}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Кнопка обновления */}
              <Button
                onClick={performAnalysis}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm"
                disabled={isLoading}
              >
                Обновить анализ
              </Button>
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-400 text-sm mb-3">
                Нажмите для запуска ИИ анализа
              </p>
              <Button
                onClick={performAnalysis}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Запустить анализ
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AIAnalysisPanel;
