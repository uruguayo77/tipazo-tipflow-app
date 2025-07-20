
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Geolocation } from '@capacitor/geolocation';
import { AIAnalyticsService } from '@/services/aiAnalyticsService';
import { MapPin, Navigation, Zap, Clock } from 'lucide-react';
import { formatTimeAMPM } from '@/utils/locationUtils';

interface LocationData {
  lat: number;
  lng: number;
  timestamp: Date;
  accuracy: number;
  speed?: number;
  heading?: number;
}

interface EnhancedGeolocationProps {
  onLocationUpdate: (location: { lat: number; lng: number }) => void;
}

const EnhancedGeolocation: React.FC<EnhancedGeolocationProps> = ({
  onLocationUpdate
}) => {
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [locationHistory, setLocationHistory] = useState<LocationData[]>([]);
  const [routeAnalysis, setRouteAnalysis] = useState<any>(null);
  const [watchId, setWatchId] = useState<string | null>(null);
  const aiService = AIAnalyticsService.getInstance();

  useEffect(() => {
    return () => {
      if (watchId) {
        Geolocation.clearWatch({ id: watchId });
      }
    };
  }, [watchId]);

  const startTracking = async () => {
    try {
      const permissions = await Geolocation.requestPermissions();
      if (permissions.location !== 'granted') {
        alert('Необходимо разрешение на использование геолокации');
        return;
      }

      const id = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 10000
        },
        (position) => {
          if (position) {
            const newLocation: LocationData = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              timestamp: new Date(),
              accuracy: position.coords.accuracy,
              speed: position.coords.speed || undefined,
              heading: position.coords.heading || undefined
            };

            setCurrentLocation(newLocation);
            onLocationUpdate({ lat: newLocation.lat, lng: newLocation.lng });
            
            setLocationHistory(prev => {
              const updated = [...prev, newLocation];
              
              // Анализируем маршрут каждые 5 точек
              if (updated.length % 5 === 0) {
                analyzeRoute(updated.slice(-20)); // Последние 20 точек
              }
              
              // Ограничиваем историю 100 точками
              return updated.slice(-100);
            });
          }
        }
      );

      setWatchId(id);
      setIsTracking(true);
    } catch (error) {
      console.error('Ошибка запуска отслеживания:', error);
    }
  };

  const stopTracking = async () => {
    if (watchId) {
      await Geolocation.clearWatch({ id: watchId });
      setWatchId(null);
    }
    setIsTracking(false);
  };

  const analyzeRoute = async (locations: LocationData[]) => {
    if (locations.length < 3) return;

    try {
      await aiService.initialize();
      const analysis = await aiService.analyzeLocationPattern(locations);
      setRouteAnalysis(analysis);
    } catch (error) {
      console.error('Ошибка анализа маршрута:', error);
    }
  };

  const formatSpeed = (speed?: number) => {
    if (!speed) return 'Неизвестно';
    const kmh = speed * 3.6;
    return `${kmh.toFixed(1)} км/ч`;
  };

  const formatAccuracy = (accuracy: number) => {
    return accuracy < 10 ? 'Высокая' : accuracy < 50 ? 'Средняя' : 'Низкая';
  };

  return (
    <Card className="bg-card/90 border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center text-lg">
          <MapPin className="w-5 h-5 mr-2 text-green-400" />
          Умная Геолокация
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Управление отслеживанием */}
        <div className="flex space-x-2">
          <Button
            onClick={isTracking ? stopTracking : startTracking}
            className={isTracking ? 
              "bg-red-600 hover:bg-red-700 text-white flex-1" : 
              "bg-green-600 hover:bg-green-700 text-white flex-1"
            }
          >
            {isTracking ? 'Остановить' : 'Запустить'} отслеживание
          </Button>
        </div>

        {/* Текущие данные */}
        {currentLocation && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="text-gray-400">Координаты:</div>
              <div className="text-white">
                {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}
              </div>
              
              <div className="text-gray-400">Точность:</div>
              <div className="text-white">
                {formatAccuracy(currentLocation.accuracy)} ({currentLocation.accuracy.toFixed(0)}м)
              </div>
              
              <div className="text-gray-400">Скорость:</div>
              <div className="text-white">{formatSpeed(currentLocation.speed)}</div>
              
              {currentLocation.heading && (
                <>
                  <div className="text-gray-400">Направление:</div>
                  <div className="text-white">{currentLocation.heading.toFixed(0)}°</div>
                </>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="text-xs">
                <Clock className="w-3 h-3 mr-1" />
                {formatTimeAMPM(currentLocation.timestamp)}
              </Badge>
              
              {isTracking && (
                <Badge className="bg-green-600 text-white text-xs">
                  <Navigation className="w-3 h-3 mr-1" />
                  Активно
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Анализ маршрута */}
        {routeAnalysis && (
          <div className="space-y-2 border-t border-border pt-3">
            <h4 className="text-sm font-semibold text-white flex items-center">
              <Zap className="w-4 h-4 mr-1" />
              Анализ маршрута:
            </h4>
            
            <div className="text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-400">Риск маршрута:</span>
                <span className={routeAnalysis.routeRisk > 0.6 ? 'text-red-400' : 'text-green-400'}>
                  {Math.round(routeAnalysis.routeRisk * 100)}%
                </span>
              </div>
              
              {routeAnalysis.anomalies.length > 0 && (
                <div className="text-orange-400">
                  Обнаружено {routeAnalysis.anomalies.length} аномалий в движении
                </div>
              )}
              
              {routeAnalysis.predictedDestination && (
                <div className="text-blue-400">
                  Предполагаемое направление: {routeAnalysis.predictedDestination.confidence > 0.5 ? 'высокая точность' : 'низкая точность'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Статистика */}
        <div className="text-xs text-gray-500 text-center">
          Собрано {locationHistory.length} точек данных
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedGeolocation;
