import React, { useState, useRef } from 'react';
import { Camera, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

interface ImageFile {
  id: string;
  file: File | null;
  preview: string;
  source: 'camera' | 'gallery' | 'file';
}

interface ImageUploaderProps {
  images: ImageFile[];
  onImagesChange: (images: ImageFile[]) => void;
  maxImages?: number;
  disabled?: boolean;
  getText: (enText: string, esText: string) => string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  images,
  onImagesChange,
  maxImages = 3,
  disabled = false,
  getText
}) => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addImage = (file: File | null, preview: string, source: 'camera' | 'gallery' | 'file') => {
    if (images.length >= maxImages) {
      toast({
        title: getText('Error', 'Error'),
        description: getText(`Maximum ${maxImages} images allowed`, `Máximo ${maxImages} imágenes permitidas`),
        variant: 'destructive',
      });
      return;
    }

    const newImage: ImageFile = {
      id: generateId(),
      file,
      preview,
      source
    };

    onImagesChange([...images, newImage]);
  };

  const removeImage = (id: string) => {
    const updatedImages = images.filter(img => img.id !== id);
    onImagesChange(updatedImages);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (images.length >= maxImages) return;

      // Проверка типа файла
      if (!file.type.startsWith('image/')) {
        toast({
          title: getText('Error', 'Error'),
          description: getText('Please select image files only', 'Por favor selecciona solo archivos de imagen'),
          variant: 'destructive',
        });
        return;
      }

      // Проверка размера файла (максимум 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: getText('Error', 'Error'),
          description: getText('Image size must be less than 10MB', 'El tamaño de la imagen debe ser menor a 10MB'),
          variant: 'destructive',
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          addImage(file, e.target.result as string, 'file');
        }
      };
      reader.readAsDataURL(file);
    });

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageCapture = async () => {
    if (!Capacitor.isNativePlatform()) {
      // На веб-платформе используем file input
      fileInputRef.current?.click();
      return;
    }

    try {
      setIsLoading(true);
      // На мобильных платформах система автоматически предложит выбор между камерой и галереей
      const image = await CapacitorCamera.getPhoto({
        quality: 80,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        // Используем Prompt для выбора между камерой и галереей, fallback на Photos
        source: (CameraSource as any).Prompt || CameraSource.Photos,
      });

      if (image.dataUrl) {
        addImage(null, image.dataUrl, 'camera');
      }
    } catch (error) {
      console.error('Error capturing image:', error);
      toast({
        title: getText('Error', 'Error'),
        description: getText('Failed to capture image', 'Error al capturar imagen'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const canAddMore = images.length < maxImages;

  return (
    <div className="space-y-4">
      {/* Загруженные изображения */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((image) => (
            <div key={image.id} className="relative group">
              <div className="aspect-square rounded-lg overflow-hidden border border-gray-200">
                <img
                  src={image.preview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute -top-2 -right-2 h-6 w-6 p-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeImage(image.id)}
                disabled={disabled}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Кнопка для добавления изображений */}
      {canAddMore && !disabled && (
        <div className="w-full">
          <Button
            type="button"
            variant="outline"
            onClick={handleImageCapture}
            disabled={isLoading}
            className={`
              w-full h-12 flex items-center justify-center gap-3 
              border-2 border-dashed border-[#83c2e5] hover:border-[#83c2e5]/80 
              transition-all duration-200 bg-[#83c2e5] hover:bg-[#83c2e5]/90 text-white
              ${isLoading ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}
            `}
          >
            <Camera className={`h-5 w-5 transition-colors ${
              isLoading ? 'text-blue-300' : 'text-white'
            }`} />
            <span className={`font-medium transition-colors ${
              isLoading ? 'text-blue-300' : 'text-white'
            }`}>
              {isLoading 
                ? getText('Loading...', 'Cargando...') 
                : getText('Add Photo to Post', 'Agregar Foto al Reporte')
              }
            </span>
            {isLoading && (
              <div className="ml-2 w-4 h-4 border-2 border-blue-300 border-t-white rounded-full animate-spin" />
            )}
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            disabled={disabled}
          />
        </div>
      )}

      {/* Информация об ограничениях */}
      <div className="text-xs text-gray-500">
        {getText(
          `${images.length}/${maxImages} images • Max 10MB each`,
          `${images.length}/${maxImages} imágenes • Máx 10MB cada una`
        )}
      </div>
    </div>
  );
};

export default ImageUploader; 