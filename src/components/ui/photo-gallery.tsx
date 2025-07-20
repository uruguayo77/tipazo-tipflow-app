import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { X, ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface PhotoGalleryProps {
  photos: string[];
  isOpen: boolean;
  onClose: () => void;
  initialIndex?: number;
}

const PhotoGallery: React.FC<PhotoGalleryProps> = ({
  photos,
  isOpen,
  onClose,
  initialIndex = 0
}) => {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setZoom(1);
  }, [initialIndex, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          goToPrevious();
          break;
        case 'ArrowRight':
          goToNext();
          break;
        case '+':
        case '=':
          zoomIn();
          break;
        case '-':
          zoomOut();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex]);

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
    setZoom(1);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
    setZoom(1);
  };

  const zoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.5, 3));
  };

  const zoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.5, 0.5));
  };

  const downloadImage = async () => {
    setLoading(true);
    try {
      const response = await fetch(photos[currentIndex]);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `photo-${currentIndex + 1}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading image:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || photos.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-screen max-h-screen w-screen h-screen bg-black/95 p-0 border-0">
        {/* Header Controls */}
        <div className="absolute top-0 left-0 right-0 z-50 flex justify-between items-center p-4 bg-gradient-to-b from-black/70 to-transparent">
          <div className="flex items-center gap-2 text-white">
            <span className="text-sm font-medium">
              {currentIndex + 1} / {photos.length}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <Button
              variant="ghost"
              size="sm"
              onClick={zoomOut}
              disabled={zoom <= 0.5}
              className="text-white hover:bg-white/20"
              title={t('zoomOut')}
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            
            <span className="text-white text-sm min-w-[3rem] text-center">
              {Math.round(zoom * 100)}%
            </span>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={zoomIn}
              disabled={zoom >= 3}
              className="text-white hover:bg-white/20"
              title={t('zoomIn')}
            >
              <ZoomIn className="w-4 h-4" />
            </Button>

            {/* Download Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={downloadImage}
              disabled={loading}
              className="text-white hover:bg-white/20"
              title={t('downloadPhoto')}
            >
              <Download className="w-4 h-4" />
            </Button>

            {/* Close Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white/20"
              title={t('close')}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Main Image Container */}
        <div className="flex items-center justify-center w-full h-full overflow-hidden">
          <img
            src={photos[currentIndex]}
            alt={`${t('photo')} ${currentIndex + 1}`}
            className="max-w-full max-h-full object-contain transition-transform duration-200 ease-in-out cursor-grab active:cursor-grabbing"
            style={{
              transform: `scale(${zoom})`,
            }}
            draggable={false}
          />
        </div>

        {/* Navigation Controls */}
        {photos.length > 1 && (
          <>
            {/* Previous Button */}
            <Button
              variant="ghost"
              size="lg"
              onClick={goToPrevious}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 p-3"
              title={t('previousPhoto')}
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>

            {/* Next Button */}
            <Button
              variant="ghost"
              size="lg"
              onClick={goToNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20 p-3"
              title={t('nextPhoto')}
            >
              <ChevronRight className="w-6 h-6" />
            </Button>
          </>
        )}

        {/* Bottom Thumbnail Navigation */}
        {photos.length > 1 && (
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 to-transparent">
            <div className="flex justify-center gap-2 overflow-x-auto max-w-full">
              {photos.map((photo, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setCurrentIndex(index);
                    setZoom(1);
                  }}
                  className={`flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    index === currentIndex
                      ? 'border-white shadow-lg'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  title={`${t('photo')} ${index + 1}`}
                >
                  <img
                    src={photo}
                    alt={`${t('photo')} ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Keyboard shortcuts info */}
        <div className="absolute bottom-4 left-4 text-white/70 text-xs">
          <div className="bg-black/50 p-2 rounded">
            <p>ESC: {t('close')} | ←/→: {t('navigate')} | +/-: {t('zoom')}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PhotoGallery; 