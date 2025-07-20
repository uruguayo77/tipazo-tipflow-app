import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { OptimizedTextarea as Textarea } from '@/components/ui/optimized-textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Camera } from '@capacitor/camera';
import { CameraResultType } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { toast } from '@/hooks/use-toast';
import { Camera as CameraIcon, MapPin, ArrowLeft, Eye, Clock, Info } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import BottomNavigation from './BottomNavigation';
import PhotoGallery from '@/components/ui/photo-gallery';
import { INCIDENT_DURATION_LIMITS } from '@/utils/locationUtils';
import { getAddressFromCoordinates, getFreshAddress } from '@/utils/geocoding';
import { SemipolarSpinner } from '@/components/ui/semipolar-spinner';

// Функция определения уровня серьезности на основе типа инцидента
const getSeverityForType = (type: string): 'low' | 'medium' | 'high' | 'critical' => {
  const criticalSeverityTypes = ['kidnapping', 'sexual_assault'];
  
  const highSeverityTypes = ['assault', 'domestic_violence', 'medical_emergency', 
                            'fire', 'arson', 'illegal_weapons'];
  
  const mediumSeverityTypes = ['theft', 'traffic_accident', 'vandalism', 
                              'drug_activity', 'vehicle_theft', 'burglary', 
                              'hit_and_run', 'missing_person'];
  
  if (criticalSeverityTypes.includes(type)) return 'critical';
  if (highSeverityTypes.includes(type)) return 'high';
  if (mediumSeverityTypes.includes(type)) return 'medium';
  return 'low';
};

const ReportScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const { user } = useAuth();
  
  // Проверяем, редактируем ли мы существующий инцидент
  const editIncident = location.state?.editIncident;
  const isEditing = !!editIncident;
  
  const mapRef = useRef<HTMLDivElement>(null);
  const [selectedType, setSelectedType] = useState<string>(editIncident?.type || '');
  const selectedTypeRef = useRef<string>(editIncident?.type || '');
  
  // --- ОПТИМИЗАЦИЯ ВВОДА ---
  // Основные состояния, обновляются с задержкой
  const [title, setTitle] = useState(editIncident?.title || '');
  const [description, setDescription] = useState(editIncident?.description || '');
  
  // Локальные состояния для мгновенного ответа UI
  const [inputTitle, setInputTitle] = useState(editIncident?.title || '');
  const [inputDescription, setInputDescription] = useState(editIncident?.description || '');

  // Debounce-эффект для заголовка
  useEffect(() => {
    const handler = setTimeout(() => {
      setTitle(inputTitle);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [inputTitle]);

  // Debounce-эффект для описания
  useEffect(() => {
    const handler = setTimeout(() => {
      setDescription(inputDescription);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [inputDescription]);
  // --- КОНЕЦ ОПТИМИЗАЦИИ ВВОДА ---

  const [photos, setPhotos] = useState<string[]>(editIncident?.photos || []);
  const [loading, setLoading] = useState(false);
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(
    editIncident ? {
      lat: editIncident.latitude,
      lng: editIncident.longitude,
      address: editIncident.address
    } : null
  );
  const [locationMethod, setLocationMethod] = useState<'map' | 'gps'>('map');
  const [marker, setMarker] = useState<mapboxgl.Marker | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  // Координаты Каракаса как [lng, lat] для Mapbox
  const CARACAS_COORDS: [number, number] = [-66.9036, 10.4850];

  // Используем ваш Mapbox токен
  const MAPBOX_TOKEN = 'pk.eyJ1IjoiaWNyeXB0b2ZyZWFrIiwiYSI6ImNtYnhieGE4cjFhcW8ya3B1NXRreThxZXIifQ.s32qHjkFoiS-Qauyqa6REg';

  // Синхронизируем ref с состоянием
  useEffect(() => {
    selectedTypeRef.current = selectedType;
  }, [selectedType]);

  // Если редактируем инцидент, устанавливаем маркер на карте после загрузки
  useEffect(() => {
    if (isEditing && editIncident && map && mapLoaded && selectedLocation) {
      console.log('Устанавливаем маркер для редактируемого инцидента:', editIncident);
      setLocationOnMap(selectedLocation.lat, selectedLocation.lng, map, false);
      
      // Центрируем карту на инциденте
      map.flyTo({
        center: [selectedLocation.lng, selectedLocation.lat],
        zoom: 15,
        duration: 1000
      });
    }
  }, [isEditing, editIncident, map, mapLoaded, selectedLocation]);

  const incidentTypes = [
    { key: 'theft', label: t('theft'), color: 'bg-warning' },
    { key: 'assault', label: t('assault'), color: 'bg-danger' },
    { key: 'vandalism', label: t('vandalism'), color: 'bg-orange-500' },
    { key: 'suspicious_activity', label: t('suspicious'), color: 'bg-yellow-500' },
    { key: 'traffic_accident', label: t('accident'), color: 'bg-red-600' },
    { key: 'other', label: t('other'), color: 'bg-gray-500' }
  ];

  // Функция для получения цвета маркера на основе типа происшествия
  const getMarkerColor = (incidentType: string) => {
    const type = incidentTypes.find(t => t.key === incidentType);
    switch (type?.key) {
      case 'assault': return '#DC2626';
      case 'traffic_accident': return '#EF4444';
      case 'theft': return '#F97316';
      case 'vandalism': return '#F59E0B';
      case 'suspicious_activity': return '#EAB308';
      case 'other': return '#84CC16';
      default: return '#DC2626';
    }
  };

  useEffect(() => {
    initializeMapbox();
  }, []);

  const initializeMapbox = () => {
    if (!mapRef.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    try {
      const newMap = new mapboxgl.Map({
        container: mapRef.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: CARACAS_COORDS,
        zoom: 12,
        pitch: 0,
        bearing: 0
      });

      newMap.addControl(new mapboxgl.NavigationControl(), 'top-right');

      newMap.on('load', () => {
        setMap(newMap);
        setMapLoaded(true);
      });

      newMap.on('click', (event) => {
        if (locationMethod === 'map' && !isGeolocating) {
          const { lng, lat } = event.lngLat;
          const currentSelectedType = selectedTypeRef.current;
          
          if (!currentSelectedType || currentSelectedType === '') {
            toast({
              title: t('selectIncidentType'),
              description: t('selectIncidentTypeDesc'),
            });
            return;
          }
          
          console.log('Клик на карту в позиции:', lat, lng);
          
          // Принудительно очищаем все маркеры перед созданием нового
          const existingMarkers = document.querySelectorAll('.mapboxgl-marker');
          console.log('Найдено маркеров для удаления:', existingMarkers.length);
          existingMarkers.forEach(markerEl => {
            markerEl.remove();
          });
          
          // Очищаем состояние
          setMarker(null);
          
          setLocationOnMap(lat, lng, newMap, false);
        }
      });
    } catch (error) {
      console.error('Ошибка при создании Mapbox карты:', error);
      toast({
        title: t('mapInitError'),
        description: t('mapInitErrorDesc'),
      });
    }
  };

  const createMarkerElement = (color: string) => {
    const el = document.createElement('div');
    el.innerHTML = `
      <svg viewBox="-4 0 36 36" width="32" height="36" xmlns="http://www.w3.org/2000/svg">
        <path d="M14,0 C21.732,0 28,5.641 28,12.6 C28,23.963 14,36 14,36 C14,36 0,24.064 0,12.6 C0,5.641 6.268,0 14,0 Z" fill="#FF6E6E"/>
        <circle cx="14" cy="14" r="7" fill="#0C0058"/>
      </svg>
    `;
    return el;
  };

  const setLocationOnMap = async (lat: number, lng: number, mapInstance?: mapboxgl.Map, showToast: boolean = true) => {
    const currentMap = mapInstance || map;
    
    if (!currentMap) {
      if (showToast) {
        toast({
          title: t('mapError'),
          description: t('mapErrorDesc'),
        });
      }
      return;
    }

    const markerColor = getMarkerColor(selectedTypeRef.current);

    try {
      // Принудительно удаляем предыдущий маркер если он существует
      if (marker) {
        console.log('Удаляем предыдущий маркер, тип:', typeof marker, 'методы:', Object.getOwnPropertyNames(marker));
        try {
          marker.remove();
          console.log('Маркер успешно удален');
        } catch (removeError) {
          console.error('Ошибка при удалении маркера:', removeError);
        }
      }

      // Очищаем состояние маркера
      setMarker(null);

      // Небольшая задержка для обеспечения удаления
      await new Promise(resolve => setTimeout(resolve, 10));

      // Создаем новый маркер
      console.log('Создаем новый маркер в позиции:', lat, lng);
      const markerElement = createMarkerElement(markerColor);
      const newMarker = new mapboxgl.Marker(markerElement)
        .setLngLat([lng, lat])
        .addTo(currentMap);
      
      // Обновляем состояние с новым маркером
      setMarker(newMarker);
      currentMap.setCenter([lng, lat]);

      // 🚀 ОБНОВЛЕНО: Получаем свежий детальный адрес
      console.log('🌐 Получаем детальный адрес для координат:', lat, lng);
      const currentLanguage = localStorage.getItem('language') || 'es';
      
      const address = await getFreshAddress(
        lat, 
        lng, 
        currentLanguage, 
        MAPBOX_TOKEN
      );

      setSelectedLocation({
        lat,
        lng,
        address
      });

      if (showToast) {
        toast({
          title: t('locationSelected'),
          description: `${t('locationSelectedDesc')}: ${address}`,
        });
      }
    } catch (error) {
      console.error('Ошибка при создании маркера:', error);
      if (showToast) {
        toast({
          title: t('markerError'),
          description: t('markerErrorDesc'),
        });
      }
    }
  };

  // Функция для принудительной очистки всех маркеров
  const clearAllMarkers = () => {
    if (map) {
      // Удаляем все маркеры с карты
      const markers = document.querySelectorAll('.mapboxgl-marker');
      markers.forEach(markerEl => {
        markerEl.remove();
      });
      console.log('Очищены все маркеры с карты, количество:', markers.length);
    }
  };

  // Обновляем маркер только при изменении типа происшествия
  useEffect(() => {
    if (selectedType && marker && selectedLocation && map) {
      console.log('Обновляем маркер для нового типа инцидента:', selectedType);
      const markerColor = getMarkerColor(selectedType);
      
      // Удаляем старый маркер
      try {
        marker.remove();
        console.log('Старый маркер удален при смене типа');
      } catch (error) {
        console.error('Ошибка удаления старого маркера:', error);
        // Принудительная очистка если не удалось удалить обычным способом
        clearAllMarkers();
      }
      
      // Создаем новый маркер с обновленным цветом
      const newMarkerElement = createMarkerElement(markerColor);
      const newMarker = new mapboxgl.Marker(newMarkerElement)
        .setLngLat([selectedLocation.lng, selectedLocation.lat])
        .addTo(map);
      
      // Обновляем состояние
      setMarker(newMarker);
    }
  }, [selectedType, map]);

  const getCurrentLocation = async () => {
    if (!selectedType || selectedType === '') {
      toast({
        title: t('selectIncidentType'),
        description: t('selectIncidentTypeGeo'),
      });
      return;
    }

    setIsGeolocating(true);

    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000
      });

      const { latitude, longitude } = position.coords;
      setLocationOnMap(latitude, longitude, map, true);
      setIsGeolocating(false);

    } catch (error) {
      console.error('Ошибка получения геолокации:', error);
      
      // Fallback на Каракас
      setLocationOnMap(CARACAS_COORDS[1], CARACAS_COORDS[0], map, true);
      setIsGeolocating(false);
      
      toast({
        title: t('geolocationError'),
        description: t('usingDefaultLocation'),
      });
    }
  };

  const uploadPhoto = async (photoDataUrl: string): Promise<string | null> => {
    if (!user) return null;

    try {
      // Преобразуем data URL в blob
      const response = await fetch(photoDataUrl);
      const blob = await response.blob();
      
      // Создаем уникальное имя файла
      const fileName = `${user.id}/${Date.now()}.jpg`;
      
      // Загружаем файл в Supabase Storage
      const { data, error } = await supabase.storage
        .from('incident-images')
        .upload(fileName, blob);

      if (error) {
        console.error('Error uploading photo:', error);
        return null;
      }

      // Получаем публичный URL
      const { data: { publicUrl } } = supabase.storage
        .from('incident-images')
        .getPublicUrl(data.path);

      return publicUrl;
    } catch (error) {
      console.error('Error processing photo:', error);
      return null;
    }
  };

  const takePhoto = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl
      });

      if (image.dataUrl) {
        setPhotos([...photos, image.dataUrl]);
        toast({
          title: t('photoAdded'),
          description: t('photoAddedDesc'),
        });
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      toast({
        title: t('cameraError'),
        description: t('cameraErrorDesc'),
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: t('authRequired'),
        description: t('authRequiredDesc'),
        variant: 'destructive',
      });
      return;
    }
    
    if (!selectedType || !title || !description) {
      toast({
        title: t('validationError'),
        description: t('fillAllFieldsDesc'),
      });
      return;
    }

    if (!selectedLocation) {
      toast({
        title: t('specifyLocation'),
        description: t('specifyLocationDesc'),
      });
      return;
    }

    setLoading(true);

    try {
      // Загружаем фотографии если они есть
      let imageUrl = null;
      if (photos.length > 0) {
        imageUrl = await uploadPhoto(photos[0]); // Берем первое фото
      }

      // Создаем инцидент в базе данных
      const { error } = await supabase
        .from('incidents')
        .insert({
          user_id: user.id,
          title,
          description,
          incident_type: selectedType as any,
          severity: getSeverityForType(selectedType),
          latitude: selectedLocation.lat,
          longitude: selectedLocation.lng,
          address: selectedLocation.address,
          image_url: imageUrl,
        });

      if (error) {
        console.error('Error creating incident:', error);
        toast({
          title: t('errorTitle'),
          description: t('reportErrorDesc'),
          variant: 'destructive',
        });
      } else {
        toast({
          title: t('reportSent'),
          description: t('reportSentDesc'),
        });
        navigate('/main', { state: { refreshIncidents: true } });
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      toast({
        title: t('errorTitle'),
        description: t('reportErrorDesc'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTypeSelection = (type: string) => {
    setSelectedType(type);
  };

  const openPhotoGallery = (index: number) => {
    setSelectedPhotoIndex(index);
    setGalleryOpen(true);
  };

  return (
    <div className="min-h-screen bg-dark">
      {/* Заголовок */}
      <div className="flex items-center justify-center mb-6 p-4">
        <h1 className="text-xl font-bold text-white">{t('reportIncident')}</h1>
      </div>

      <div className="p-4 pb-24">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Тип происшествия */}
          <Card className="profile-card-neumorph" style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}>
            <CardHeader>
              <CardTitle className="text-white">{t('incidentType')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {incidentTypes.map((type) => (
                  <Button
                    key={type.key}
                    type="button"
                    variant={selectedType === type.key ? "default" : "outline"}
                    onClick={() => handleTypeSelection(type.key)}
                    className={selectedType === type.key ? 
                      `${type.color} hover:opacity-80 text-white` : 
                      "border-border text-gray-400 hover:text-white"
                    }
                  >
                    {type.label}
                  </Button>
                ))}
              </div>
              {/* Информация о времени жизни инцидента */}
              {selectedType && (
                <div className="mt-4 p-3 bg-[#23272b] border border-[#2d3237] rounded-lg">
                  <div className="flex items-start space-x-2">
                    <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm">
                      <p className="text-blue-400 font-medium mb-1">{t('incidentDuration')}</p>
                      <p className="text-gray-300">
                        {(() => {
                          const duration = INCIDENT_DURATION_LIMITS[selectedType as keyof typeof INCIDENT_DURATION_LIMITS] || 24;
                          const incidentTypeLabel = incidentTypes.find(t => t.key === selectedType)?.label;
                          if (duration < 24) {
                            return `${incidentTypeLabel} ${t('expiresIn')} ${duration} ${t('hoursShort')}`;
                          } else {
                            const days = Math.floor(duration / 24);
                            const hours = duration % 24;
                            if (hours === 0) {
                              return `${incidentTypeLabel} ${t('expiresIn')} ${days} ${t('daysShort')}`;
                            } else {
                              return `${incidentTypeLabel} ${t('expiresIn')} ${days} ${t('daysShort')} ${hours} ${t('hoursShort')}`;
                            }
                          }
                        })()}
                      </p>
                      <div className="flex items-center mt-1">
                        <Clock className="w-3 h-3 text-gray-400 mr-1" />
                        <p className="text-xs text-gray-400">
                          {t('autoRemovalInfo')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Местоположение */}
          <Card className="profile-card-neumorph" style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}>
            <CardHeader>
              <CardTitle className="text-white">{t('incidentLocation')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Способ выбора местоположения */}
              <div className="space-y-3">
                <RadioGroup
                  value={locationMethod}
                  onValueChange={(value: 'map' | 'gps') => {
                    setLocationMethod(value);
                  }}
                  className="flex flex-row space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="map" id="map" />
                    <label htmlFor="map" className="text-white text-sm">{t('selectOnMap')}</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="gps" id="gps" />
                    <label htmlFor="gps" className="text-white text-sm">{t('currentLocation')}</label>
                  </div>
                </RadioGroup>
              </div>

              {/* Кнопка получения геолокации */}
              {locationMethod === 'gps' && (
                <div className="flex space-x-2">
                  <Button
                    type="button"
                    onClick={getCurrentLocation}
                    disabled={!selectedType || isGeolocating}
                    className="bg-[#4fcbe9] hover:bg-[#4fcbe9]/90 text-white disabled:opacity-50"
                  >
                    {isGeolocating ? t('determining') : t('useMyGeolocation')}
                  </Button>
                </div>
              )}

              {/* Статус загрузки карты */}
              {!mapLoaded && (
                <div className="bg-dark-light border border-border rounded p-3 flex flex-col items-center justify-center">
                  <SemipolarSpinner size={40} color="#3b82f6" className="mb-2" />
                  <p className="text-gray-400 text-sm">{t('loadingMapboxMap')}</p>
                </div>
              )}

              {/* Mapbox карта */}
              <div className="h-64 relative rounded-lg overflow-hidden">
                <div 
                  ref={mapRef}
                  className="w-full h-full"
                />
                {locationMethod === 'map' && mapLoaded && !isGeolocating && (
                  <div className="absolute top-2 left-2 bg-black/70 text-white text-xs p-2 rounded">
                    {selectedType ? 
                      `${t('clickToSelectLocation')} ${incidentTypes.find(t => t.key === selectedType)?.label.toLowerCase()}` :
                      t('firstSelectIncidentType')
                    }
                  </div>
                )}
              </div>

              {/* Информация о выбранном местоположении */}
              {selectedLocation && (
                <div className="bg-dark-light border border-border rounded p-3">
                  <div className="flex items-start space-x-2">
                    <MapPin className="w-4 h-4 text-red-500 mt-0.5" />
                    <div>
                      <p className="text-white text-sm font-medium">{t('selectedLocation')}:</p>
                      <p className="text-gray-400 text-xs">{selectedLocation.address}</p>
                      <p className="text-gray-500 text-xs">
                        {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                      </p>
                      {selectedType && (
                        <p className="text-gray-400 text-xs mt-1">
                          {t('type')}: {incidentTypes.find(t => t.key === selectedType)?.label}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Заголовок и описание */}
          <Card className="profile-card-neumorph" style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}>
            <CardHeader>
              <CardTitle className="text-white">{t('title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                placeholder={t('titlePlaceholder')}
                value={inputTitle}
                onChange={(e) => setInputTitle(e.target.value)}
                className="bg-dark-light border-border text-white"
              />
            </CardContent>
          </Card>

          <Card className="profile-card-neumorph" style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}>
            <CardHeader>
              <CardTitle className="text-white">{t('detailedDescription')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder={t('descriptionPlaceholder')}
                value={inputDescription}
                onChange={(e) => setInputDescription(e.target.value)}
                rows={4}
                className="bg-dark-light border-border text-white"
              />
            </CardContent>
          </Card>

          {/* Фотографии */}
          <Card className="profile-card-neumorph" style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}>
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                {t('photos')}
                <Badge variant="outline" className="text-warning border-warning">
                  {photos.length}/5
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={takePhoto}
                  disabled={photos.length >= 5}
                  className="w-full border-border text-gray-400 hover:text-white"
                >
                  <CameraIcon className="w-5 h-5 mr-2" />
                  {t('takePhoto')}
                </Button>

                {photos.length > 0 && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      {photos.map((photo, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={photo}
                            alt={`${t('photo')} ${index + 1}`}
                            className="w-full h-20 object-cover rounded border border-border cursor-pointer transition-all duration-200 group-hover:brightness-75"
                            onClick={() => openPhotoGallery(index)}
                          />
                          {/* View overlay */}
                          <div 
                            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/40 rounded cursor-pointer"
                            onClick={() => openPhotoGallery(index)}
                          >
                            <Eye className="w-5 h-5 text-white" />
                          </div>
                          {/* Delete button */}
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPhotos(photos.filter((_, i) => i !== index));
                            }}
                            className="absolute -top-2 -right-2 w-6 h-6 rounded-full p-0 z-10"
                          >
                            ×
                          </Button>
                          {/* Photo counter */}
                          {photos.length > 1 && (
                            <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded">
                              {index + 1}/{photos.length}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    {photos.length > 1 && (
                      <p className="text-xs text-gray-400 text-center">
                        {t('clickToViewGallery')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-[#f3533b] text-white text-lg font-semibold py-3 mt-6 hover:bg-[#f3533b]/90"
          >
            {loading ? t('sending') : t('sendReport')}
          </Button>
        </form>
      </div>

      {/* Photo Gallery */}
      {photos.length > 0 && (
        <PhotoGallery
          photos={photos}
          isOpen={galleryOpen}
          onClose={() => setGalleryOpen(false)}
          initialIndex={selectedPhotoIndex}
        />
      )}

      {/* Нижняя навигация */}
      <BottomNavigation />
    </div>
  );
};

export default ReportScreen;
