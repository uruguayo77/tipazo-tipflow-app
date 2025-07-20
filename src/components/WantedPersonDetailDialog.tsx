import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { MapPin, Calendar, Phone, ImageIcon } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatDateTimeAMPM } from '@/utils/locationUtils';
import UserDisplayWrapper from './UserDisplayWrapper';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import type { WantedPerson } from '@/integrations/supabase/types';

interface WantedPersonDetailDialogProps {
  person: WantedPerson | null;
  isOpen: boolean;
  onClose: () => void;
}

const WantedPersonDetailDialog: React.FC<WantedPersonDetailDialogProps> = ({ person, isOpen, onClose }) => {
  const { t } = useLanguage();

  if (!person) {
    return null;
  }
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-red-600 hover:bg-red-700';
      case 'caught': return 'bg-green-600 hover:bg-green-700';
      case 'inactive': return 'bg-gray-600 hover:bg-gray-700';
      default: return 'bg-gray-600 hover:bg-gray-700';
    }
  };

  // Преобразуем все возможные форматы фотографий в массив
  const images = person.images 
    ? Array.isArray(person.images) 
      ? person.images 
      : [person.images]
    : person.image_url 
      ? [person.image_url]
      : [];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card text-white rounded-2xl shadow-2xl max-w-lg mx-auto max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pt-4">
          {/* Карусель фотографий */}
          {images.length > 0 ? (
            <div className="w-full h-64 mb-6 overflow-hidden rounded-xl">
              <Carousel className="w-full h-full">
                <CarouselContent>
                  {images.map((image, index) => (
                    <CarouselItem key={index}>
                      <div className="w-full h-64 relative">
                        <img
                          src={image}
                          alt={`${person.name} - ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                {images.length > 1 && (
                  <>
                    <CarouselPrevious className="left-2" />
                    <CarouselNext className="right-2" />
                  </>
                )}
              </Carousel>
            </div>
          ) : (
            <div className="w-full h-64 mb-6 bg-dark-light rounded-xl flex items-center justify-center border-2 border-dashed border-gray-600">
              <div className="text-gray-400 text-center">
                <ImageIcon className="w-16 h-16 mx-auto mb-3 stroke-1" />
                <p className="text-lg font-medium">{t('wanted_no_photo')}</p>
                <p className="text-sm text-gray-500 mt-1">{t('wanted_no_photo_desc')}</p>
              </div>
            </div>
          )}
          
          {/* Заголовок и статус */}
          <div className="flex justify-between items-center mb-2">
            <DialogTitle className="text-2xl font-bold">{person.name}</DialogTitle>
            <Badge className={`text-sm ${getStatusColor(person.status)}`}>
              {t(`wanted_status_${person.status}`)}
            </Badge>
          </div>
          
          {/* Возраст */}
          {person.age && (
            <DialogDescription className="text-lg text-gray-400">
              {t('person_age', { age: person.age })}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Основная информация */}
        <div className="space-y-4">
          {/* Описание */}
          {person.description && (
            <div className="bg-dark-light/50 p-4 rounded-lg">
              <p className="text-base leading-relaxed text-gray-200">{person.description}</p>
            </div>
          )}
          
          {/* Детали */}
          <div className="grid grid-cols-1 gap-3">
            {person.last_seen_location && (
              <div className="flex items-center gap-3 p-3 bg-dark-light/50 rounded-lg">
                <MapPin className="w-5 h-5 text-red-400 flex-shrink-0" />
                <div>
                  <div className="text-xs text-gray-400">{t('last_seen_location')}</div>
                  <span className="font-medium text-gray-200">{person.last_seen_location}</span>
                </div>
              </div>
            )}
            
            {person.last_seen_date && (
              <div className="flex items-center gap-3 p-3 bg-dark-light/50 rounded-lg">
                <Calendar className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <div>
                  <div className="text-xs text-gray-400">{t('last_seen_date')}</div>
                  <span className="font-medium text-gray-200">
                    {formatDateTimeAMPM(new Date(person.last_seen_date))}
                  </span>
                </div>
              </div>
            )}
            
            {person.contact_info && (
              <div className="flex items-center gap-3 p-3 bg-dark-light/50 rounded-lg">
                <Phone className="w-5 h-5 text-green-400 flex-shrink-0" />
                <div>
                  <div className="text-xs text-gray-400">{t('contact_info')}</div>
                  <span className="font-medium text-gray-200">{person.contact_info}</span>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Футер */}
        <DialogFooter className="border-t border-border pt-4 mt-4 text-xs text-gray-500 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span>{t('added_by')}:</span>
            {person.user_id && <UserDisplayWrapper userId={person.user_id} size="xs" />}
          </div>
          <span>
            {t('added_on')}: {formatDateTimeAMPM(new Date(person.created_at))}
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WantedPersonDetailDialog; 