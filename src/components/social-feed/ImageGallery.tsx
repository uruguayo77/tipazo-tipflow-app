import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { motion, AnimatePresence } from 'framer-motion';

interface PostImage {
  id: string;
  image_url: string;
  alt_text?: string;
  image_order: number;
}

interface ImageGalleryProps {
  images: PostImage[];
  className?: string;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({ images, className = '' }) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageAspectRatios, setImageAspectRatios] = useState<Record<string, number>>({});

  if (!images || images.length === 0) return null;

  // Сортируем изображения по порядку
  const sortedImages = [...images].sort((a, b) => a.image_order - b.image_order);

  // Функция для загрузки изображения и определения его пропорций
  const loadImageAspectRatio = (imageUrl: string, imageId: string) => {
    return new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const aspectRatio = img.width / img.height;
        setImageAspectRatios(prev => ({
          ...prev,
          [imageId]: aspectRatio
        }));
        resolve();
      };
      img.onerror = () => {
        // Fallback к стандартному соотношению при ошибке
        setImageAspectRatios(prev => ({
          ...prev,
          [imageId]: 1 // квадратное по умолчанию
        }));
        resolve();
      };
      img.src = imageUrl;
    });
  };

  // Загружаем пропорции для всех изображений при изменении списка
  useEffect(() => {
    const loadAllAspectRatios = async () => {
      const promises = sortedImages.map(image => 
        loadImageAspectRatio(image.image_url, image.id)
      );
      await Promise.all(promises);
    };

    if (sortedImages.length > 0) {
      loadAllAspectRatios();
    }
  }, [sortedImages]);

  const openLightbox = (index: number) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const goToPrevious = () => {
    setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : sortedImages.length - 1));
  };

  const goToNext = () => {
    setCurrentImageIndex((prev) => (prev < sortedImages.length - 1 ? prev + 1 : 0));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goToPrevious();
    if (e.key === 'ArrowRight') goToNext();
    if (e.key === 'Escape') closeLightbox();
  };

  // Определяем layout в зависимости от количества изображений
  const getGridLayout = () => {
    switch (sortedImages.length) {
      case 1:
        return 'grid-cols-1';
      case 2:
        return 'grid-cols-2';
      case 3:
        return 'grid-cols-2 md:grid-cols-3';
      default:
        return 'grid-cols-2';
    }
  };

  const getImageStyle = (index: number) => {
    if (sortedImages.length === 3 && index === 0) {
      return 'md:row-span-2'; // Первое изображение занимает 2 ряда на md+ экранах
    }
    return '';
  };

  const getImageContainerClass = (index: number, imageId: string) => {
    const baseClasses = 'relative cursor-pointer group overflow-hidden rounded-lg bg-gray-100';
    const styleClasses = getImageStyle(index);
    
    // Получаем реальное соотношение сторон изображения
    const aspectRatio = imageAspectRatios[imageId];
    
    // Если пропорции еще не загружены, используем fallback
    if (!aspectRatio) {
      const fallbackClass = sortedImages.length === 1 ? 'aspect-video' : 'aspect-square';
      return `${baseClasses} ${styleClasses} ${fallbackClass}`;
    }
    
    // Определяем максимальную высоту в зависимости от количества изображений (уменьшено в 2 раза)
    let maxHeight = '';
    if (sortedImages.length === 1) {
      maxHeight = 'max-h-48'; // 192px для одного изображения (было 384px)
    } else if (sortedImages.length === 2) {
      maxHeight = 'max-h-40'; // 160px для двух изображений (было 320px)
    } else {
      maxHeight = index === 0 ? 'max-h-40' : 'max-h-20'; // Первое 160px, остальные 80px (было 320px/160px)
    }
    
    return `${baseClasses} ${styleClasses} ${maxHeight}`;
  };

  const getImageContainerStyle = (imageId: string) => {
    const aspectRatio = imageAspectRatios[imageId];
    if (!aspectRatio) return {};
    
    return {
      aspectRatio: aspectRatio.toString()
    };
  };

  return (
    <>
      {/* Галерея изображений */}
      <div className={`${className} mt-3`}>
        <div className={`grid gap-1 ${getGridLayout()}`}>
          {sortedImages.map((image, index) => (
            <div
              key={image.id}
              className={getImageContainerClass(index, image.id)}
              style={getImageContainerStyle(image.id)}
              onClick={(e) => {
                e.stopPropagation();
                openLightbox(index);
              }}
            >
              <img
                src={image.image_url}
                alt={image.alt_text || `Image ${index + 1}`}
                className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105 max-w-full max-h-full"
                style={{ objectPosition: 'center' }}
                loading="lazy"
              />
              
              {/* Показываем индикатор загрузки если пропорции еще не определены */}
              {!imageAspectRatios[image.id] && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                  <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
                </div>
              )}
              {/* Overlay с иконкой увеличения */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                <ZoomIn className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-6 h-6" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      <Dialog open={lightboxOpen} onOpenChange={closeLightbox}>
        <DialogContent 
          className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-none"
          onKeyDown={handleKeyDown}
        >
          <div className="relative w-full h-[95vh] flex items-center justify-center">
            {/* Кнопка закрытия */}
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-4 right-4 z-50 text-white hover:bg-white/20 h-10 w-10 p-0"
              onClick={closeLightbox}
            >
              <X className="h-5 w-5" />
            </Button>

            {/* Навигация - предыдущее изображение */}
            {sortedImages.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute left-4 top-1/2 -translate-y-1/2 z-50 text-white hover:bg-white/20 h-12 w-12 p-0"
                onClick={goToPrevious}
              >
                <ChevronLeft className="h-6 w-6" />
              </Button>
            )}

            {/* Изображение */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentImageIndex}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className="relative max-w-full max-h-full flex items-center justify-center"
              >
                <img
                  src={sortedImages[currentImageIndex]?.image_url}
                  alt={sortedImages[currentImageIndex]?.alt_text || `Image ${currentImageIndex + 1}`}
                  className="max-w-full max-h-full object-contain"
                  style={{ 
                    objectPosition: 'center',
                    maxWidth: '90vw',
                    maxHeight: '80vh'
                  }}
                />
              </motion.div>
            </AnimatePresence>

            {/* Навигация - следующее изображение */}
            {sortedImages.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-4 top-1/2 -translate-y-1/2 z-50 text-white hover:bg-white/20 h-12 w-12 p-0"
                onClick={goToNext}
              >
                <ChevronRight className="h-6 w-6" />
              </Button>
            )}

            {/* Индикатор изображений */}
            {sortedImages.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50">
                <div className="flex gap-2 bg-black/50 rounded-full px-3 py-2">
                  {sortedImages.map((_, index) => (
                    <button
                      key={index}
                      className={`w-2 h-2 rounded-full transition-all ${
                        index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                      }`}
                      onClick={() => setCurrentImageIndex(index)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Информация об изображении */}
            <div className="absolute bottom-4 right-4 text-white text-sm bg-black/50 rounded px-2 py-1">
              {currentImageIndex + 1} / {sortedImages.length}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ImageGallery; 