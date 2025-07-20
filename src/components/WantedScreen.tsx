import React, { useState, useEffect, useRef } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { OptimizedTextarea as Textarea } from '@/components/ui/optimized-textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Search, User, MapPin, Calendar as CalendarIcon, Phone, Camera, X, Trash2, Edit, MoreVertical, CheckCircle, XCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguageToggle from './LanguageToggle';
import BottomNavigation from './BottomNavigation';
import { useWantedPersons } from '@/hooks/useWantedPersons';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';
import UserRoleBadgeWrapper from './UserRoleBadgeWrapper';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatDateOnly, formatDateTimeAMPM } from '@/utils/locationUtils';
import WantedPersonDetailDialog from './WantedPersonDetailDialog';
import { realtimeService } from '@/services/realtimeService';

const WantedScreen = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { wantedPersons, isLoading, addWantedPerson, updateWantedPerson, deleteWantedPerson, isAdding, isUpdating, isDeleting } = useWantedPersons();
  const { isAdmin, canDeleteWantedPerson } = useUserRole();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    description: '',
    lastSeenLocation: '',
    lastSeenDate: '',
    contactInfo: ''
  });

  const wantedChannelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!wantedChannelRef.current) {
      wantedChannelRef.current = realtimeService
        .getChannel('wanted-persons-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'wanted_persons'
          },
          () => {
            // Data will be refreshed automatically by React Query
          }
        )
        .subscribe();
    }

    return () => {
      realtimeService.dropChannel('wanted-persons-realtime');
      wantedChannelRef.current = null;
    };
  }, []);

  const handleCardClick = (person) => {
    setSelectedPerson(person);
    setIsDetailOpen(true);
  };

  const filteredPersons = wantedPersons.filter(person =>
    person.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (person.description && person.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      // Проверяем размер файла (максимум 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: 'Ошибка',
          description: `Файл ${file.name} превышает 5MB`,
          variant: 'destructive',
        });
        return false;
      }

      // Проверяем тип файла
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Ошибка',
          description: `Файл ${file.name} не является изображением`,
          variant: 'destructive',
        });
        return false;
      }

      return true;
    });

    if (validFiles.length > 0) {
      setSelectedImages(prev => [...prev, ...validFiles]);
      
      // Создаем превью для каждого файла
      validFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          setImagePreviews(prev => [...prev, e.target?.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (files: File[]): Promise<string[]> => {
    try {
      setIsUploadingImage(true);
      
      const uploadPromises = files.map(async (file) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `wanted-persons/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, file);

        if (uploadError) {
          console.error('Upload error:', uploadError);
          return null;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        return publicUrl;
      });

      const urls = await Promise.all(uploadPromises);
      return urls.filter((url): url is string => url !== null);
    } catch (error) {
      console.error('Error uploading images:', error);
      return [];
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.description) {
      toast({
        title: t('validationError'),
        description: t('fillAllFields'),
        variant: 'destructive',
      });
      return;
    }

    try {
      let imageUrls: string[] = [];
      
      // Загружаем изображения если выбраны
      if (selectedImages.length > 0) {
        imageUrls = await uploadImages(selectedImages);
        if (imageUrls.length === 0) {
          toast({
            title: 'Ошибка',
            description: 'Не удалось загрузить изображения',
            variant: 'destructive',
          });
          return;
        }
      }

      await addWantedPerson.mutateAsync({
        name: formData.name,
        age: formData.age ? parseInt(formData.age) : null,
        description: formData.description,
        last_seen_location: formData.lastSeenLocation || null,
        last_seen_date: formData.lastSeenDate || null,
        contact_info: formData.contactInfo || null,
        status: 'active',
        images: imageUrls,
        latitude: null,
        longitude: null,
      });

      // Сбрасываем форму
      setFormData({
        name: '',
        age: '',
        description: '',
        lastSeenLocation: '',
        lastSeenDate: '',
        contactInfo: ''
      });
      setSelectedImages([]);
      setImagePreviews([]);
      setIsDialogOpen(false);
      
      toast({
        title: t('personAdded'),
        description: t('personAddedDesc'),
      });
    } catch (error) {
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '';
      case 'caught': return 'bg-green-600';
      case 'inactive': return 'bg-gray-600';
      default: return 'bg-gray-600';
    }
  };

  // Add this function to format the date
  const formatDate = (date: Date | undefined) => {
    if (!date) return '';
    return format(date, 'yyyy-MM-dd');
  };

  const handleDeletePerson = async (personId: string, personUserId?: string) => {
    if (!canDeleteWantedPerson(personUserId)) {
      toast({
        title: t('accessDenied'),
        description: t('accessDeniedDelete'),
        variant: 'destructive',
      });
      return;
    }

    try {
      await deleteWantedPerson.mutateAsync(personId);
      toast({
        title: t('wantedDeleted'),
        description: t('wantedDeletedDesc'),
      });
    } catch (error) {
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  const handleStatusChange = async (personId: string, newStatus: 'active' | 'caught' | 'inactive', personUserId?: string) => {
    if (!canDeleteWantedPerson(personUserId)) {
      toast({
        title: t('accessDenied'),
        description: t('accessDeniedStatus'),
        variant: 'destructive',
      });
      return;
    }

    try {
      await updateWantedPerson.mutateAsync({
        id: personId,
        status: newStatus
      });
      
      const statusText = t(newStatus);
      toast({
        title: t('statusChanged'),
        description: t('statusChangedDesc', { status: statusText }),
      });
    } catch (error) {
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-dark">
      {/* Header */}
      <div className="pt-6 pb-2 flex items-center justify-center relative">
        <h1 className="text-xl font-bold text-white text-center w-full">{t('wantedPersons')}</h1>
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          <LanguageToggle />
        </div>
      </div>

      {/* Search and Add */}
      <div className="p-4 space-y-4">
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              textType="search"
              placeholder={t('searchPerson')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-dark-light border-border text-white"
            />
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#f3533b] hover:opacity-90">
                <Plus className="w-4 h-4 mr-2" />
                {t('addWantedPerson')}
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border max-w-md mx-auto max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-white text-center">{t('addWantedPerson')}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Photo Upload Section */}
                <div className="space-y-3 flex flex-col items-center">
                  <label className="text-sm font-medium text-gray-300 text-center">{t('photos')} ({imagePreviews.length} {t('selected')})</label>
                  <div className="grid grid-cols-3 gap-3">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-24 rounded-lg object-cover border-2 border-border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeImage(index)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                        <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded">
                          {index + 1}
                        </div>
                      </div>
                    ))}
                    {imagePreviews.length < 5 && (
                      <label className="cursor-pointer group">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          multiple
                          className="hidden"
                        />
                        <div className="w-full h-24 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center hover:bg-dark-light transition-colors group-hover:border-blue-400">
                          <Camera className="w-6 h-6 text-gray-400 group-hover:text-blue-400" />
                          <span className="text-xs text-gray-400 group-hover:text-blue-400 mt-1">
                            {imagePreviews.length === 0 ? t('addPhoto') : t('addMore')}
                          </span>
                        </div>
                      </label>
                    )}
                  </div>
                  {imagePreviews.length >= 5 && (
                    <p className="text-xs text-yellow-400">{t('maxPhotosReached')}</p>
                  )}
                </div>

                <Input
                  textType="name"
                  placeholder={t('personName')}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="bg-dark-light border-border text-white"
                />
                <Input
                  type="number"
                  placeholder={t('age')}
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="bg-dark-light border-border text-white"
                />
                <Textarea
                  textType="description"
                  placeholder={t('description')}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  className="bg-dark-light border-border text-white min-h-[80px]"
                />
                <Input
                  placeholder={t('lastSeenLocation')}
                  value={formData.lastSeenLocation}
                  onChange={(e) => setFormData({ ...formData, lastSeenLocation: e.target.value })}
                  className="bg-dark-light border-border text-white"
                />
                <div className="grid gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={`w-full justify-start text-left font-normal bg-dark-light border-border text-white ${!formData.lastSeenDate && "text-muted-foreground"}`}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.lastSeenDate ? format(new Date(formData.lastSeenDate), 'PPP', { locale: es }) : t('lastSeenDate')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-card border-border" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.lastSeenDate ? new Date(formData.lastSeenDate) : undefined}
                        onSelect={(date) => setFormData({ ...formData, lastSeenDate: date ? formatDate(date) : '' })}
                        initialFocus
                        locale={es}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <Input
                  placeholder={t('contactInfo')}
                  value={formData.contactInfo}
                  onChange={(e) => setFormData({ ...formData, contactInfo: e.target.value })}
                  className="bg-dark-light border-border text-white"
                />
                <div className="flex space-x-2">
                  <Button 
                    type="submit" 
                    disabled={isAdding || isUploadingImage} 
                    className="flex-1 bg-[#f3533b] hover:opacity-90"
                  >
                    {isAdding || isUploadingImage ? t('uploading') : t('submit')}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsDialogOpen(false);
                      setSelectedImages([]);
                      setImagePreviews([]);
                    }} 
                    className="border-border text-gray-400"
                  >
                    {t('cancel')}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Wanted Persons List */}
      <div className="flex-1 overflow-y-auto pb-24 px-4">
        {isLoading ? (
          <div className="text-center text-gray-500 py-8">
            <p>{t('loading')}</p>
          </div>
        ) : filteredPersons.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>{t('noWantedPersons')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPersons.map((person) => (
              <Card 
                key={person.id} 
                className="profile-card-neumorph hover:bg-card/80 transition-colors cursor-pointer" 
                style={{
                  borderRadius: '14px',
                  background: '#1e2327',
                  boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
                  border: '1px solid #23272b'
                }}
                onClick={() => handleCardClick(person)}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Photo Section */}
                    <div className="flex-shrink-0 relative">
                      {person.images?.[0] || person.image_url ? (
                        <>
                          <img
                            src={person.images?.[0] || person.image_url}
                            alt={person.name}
                            className="w-16 h-16 rounded-lg object-cover border border-border"
                          />
                          {/* Индикатор количества фотографий */}
                          {person.images && person.images.length > 1 && (
                            <div className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                              {person.images.length}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="w-16 h-16 bg-dark-light border border-border rounded-lg flex items-center justify-center">
                          <User className="w-8 h-8 text-gray-400" />
                        </div>
                      )}
                    </div>

                    {/* Content Section */}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-white text-lg">{person.name}</h3>
                          </div>
                          {person.age && <p className="text-gray-400">{person.age} {t('years')}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            className={`text-white`}
                            style={person.status === 'active' ? { background: '#f3533b' } : {}}
                          >
                            {t(person.status)}
                          </Badge>
                          
                          {/* Модерационные кнопки для администраторов */}
                          {canDeleteWantedPerson(person.user_id) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-gray-400 hover:text-white hover:bg-dark-light"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent className="bg-card border-border" align="end">
                                {person.status !== 'active' && (
                                  <DropdownMenuItem 
                                    onClick={() => handleStatusChange(person.id, 'active', person.user_id)}
                                    className="text-green-400 hover:bg-dark-light cursor-pointer"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    {t('markAsActive')}
                                  </DropdownMenuItem>
                                )}
                                {person.status !== 'caught' && (
                                  <DropdownMenuItem 
                                    onClick={() => handleStatusChange(person.id, 'caught', person.user_id)}
                                    className="text-blue-400 hover:bg-dark-light cursor-pointer"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    {t('markAsFound')}
                                  </DropdownMenuItem>
                                )}
                                {person.status !== 'inactive' && (
                                  <DropdownMenuItem 
                                    onClick={() => handleStatusChange(person.id, 'inactive', person.user_id)}
                                    className="text-yellow-400 hover:bg-dark-light cursor-pointer"
                                  >
                                    <XCircle className="w-4 h-4 mr-2" />
                                    {t('markAsClosed')}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem 
                                  onClick={() => handleDeletePerson(person.id, person.user_id)}
                                  className="text-red-400 hover:bg-dark-light cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  {t('delete')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-gray-300 mb-3 text-sm">{person.description}</p>
                      
                      {person.last_seen_location && (
                        <div className="flex items-center text-sm text-gray-400 mb-1">
                          <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                          <span className="truncate">{person.last_seen_location}</span>
                        </div>
                      )}
                      
                      {person.last_seen_date && (
                        <div className="flex items-center text-sm text-gray-400 mb-1">
                          <CalendarIcon className="w-4 h-4 mr-2 flex-shrink-0" />
                          {formatDateOnly(new Date(person.last_seen_date))}
                        </div>
                      )}
                      
                      {person.contact_info && (
                        <div className="flex items-center text-sm text-gray-400 mb-1">
                          <Phone className="w-4 h-4 mr-2 flex-shrink-0" />
                          <span className="truncate">{person.contact_info}</span>
                        </div>
                      )}
                      
                      {/* Информация о создателе для администраторов */}
                      {isAdmin() && (
                        <div className="mt-2 pt-2 border-t border-border">
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <div className="flex items-center space-x-4">
                              <span>
                                {t('createdAt')}: {formatDateTimeAMPM(new Date(person.created_at))}
                              </span>
                              <UserRoleBadgeWrapper userId={person.user_id} size="xs" />
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {t('expiresAfter')} 30 {t('daysText')}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <BottomNavigation />

      {/* Диалог для просмотра деталей */}
      <WantedPersonDetailDialog 
        person={selectedPerson}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      />
    </div>
  );
};

export default WantedScreen;
