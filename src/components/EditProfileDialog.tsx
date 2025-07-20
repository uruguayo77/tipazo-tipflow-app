import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from '@/hooks/use-toast';
import { Upload, Key, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import ChangePasswordDialog from './ChangePasswordDialog';

interface EditProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  userName: string;
  userAvatar?: string;
  userBio?: string;
  onProfileUpdate: (name: string, email: string, avatar?: string, bio?: string) => void;
}

const EditProfileDialog: React.FC<EditProfileDialogProps> = ({
  isOpen,
  onClose,
  userEmail,
  userName,
  userAvatar,
  userBio,
  onProfileUpdate
}) => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [name, setName] = useState(userName);
  const [email, setEmail] = useState(userEmail);
  const [avatar, setAvatar] = useState(userAvatar || '');
  const [bio, setBio] = useState(userBio || '');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Обновляем состояние когда пропсы изменяются
  React.useEffect(() => {
    setName(userName);
    setEmail(userEmail);
    setAvatar(userAvatar || '');
    setBio(userBio || '');
  }, [userName, userEmail, userAvatar, userBio]);

  const deleteOldAvatars = async () => {
    if (!user) return;

    try {
      // List all files for this user
      const { data: files } = await supabase.storage
        .from('avatars')
        .list('', {
          search: user.id
        });

      if (files && files.length > 0) {
        // Delete old avatar files
        const filePaths = files.map(file => file.name);
        await supabase.storage
          .from('avatars')
          .remove(filePaths);
      }
    } catch (error) {
      console.error('Error deleting old avatars:', error);
    }
  };

  const uploadAvatarToSupabase = async (file: File): Promise<string | null> => {
    if (!user) return null;

    try {
      setUploading(true);

      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      // Try to create bucket if it doesn't exist
      const { data: buckets } = await supabase.storage.listBuckets();
      const avatarBucket = buckets?.find(bucket => bucket.name === 'avatars');
      
      if (!avatarBucket) {
        const { error: bucketError } = await supabase.storage.createBucket('avatars', {
          public: true,
          allowedMimeTypes: ['image/*'],
          fileSizeLimit: 5242880 // 5MB
        });
        
        if (bucketError) {
          console.error('Bucket creation error:', bucketError);
        }
      }

      // Delete old avatars before uploading new one
      await deleteOldAvatars();

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        toast({
          title: t('errorTitle'),
          description: 'Error uploading avatar: ' + uploadError.message,
          variant: 'destructive',
        });
        return null;
      }

      // Get public URL
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error('Avatar upload error:', error);
      toast({
        title: t('errorTitle'),
        description: 'Error uploading avatar',
        variant: 'destructive',
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: t('avatarError'),
        description: t('avatarSizeError'),
        variant: 'destructive',
      });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: t('avatarError'),
        description: t('avatarTypeError'),
        variant: 'destructive',
      });
      return;
    }

    // Upload to Supabase
    const avatarUrl = await uploadAvatarToSupabase(file);
    if (avatarUrl) {
      setAvatar(avatarUrl);
      toast({
        title: t('avatarUploaded'),
        description: t('avatarUploadedDesc'),
      });
    }
  };

  const handleSave = async () => {
    if (!user) return;

    // Валидация
    if (!name.trim()) {
      toast({
        title: t('errorTitle'),
        description: t('namePlaceholder'),
      });
      return;
    }

    if (!email.trim()) {
      toast({
        title: t('errorTitle'),
        description: 'Email is required',
      });
      return;
    }

    try {
      setSaving(true);

      // Update profile in Supabase
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: name,
          email: email,
          avatar_url: avatar || null,
          bio: bio || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) {
        console.error('Profile update error:', error);
        toast({
          title: t('errorTitle'),
          description: 'Error updating profile',
          variant: 'destructive',
        });
        return;
      }

      // Update localStorage for immediate UI updates
    localStorage.setItem('userEmail', email);
    localStorage.setItem('userName', name);
    if (avatar) {
      localStorage.setItem('userAvatar', avatar);
    }

      // Call parent callback
    onProfileUpdate(name, email, avatar, bio);
    
    toast({
      title: t('profileUpdated'),
      description: t('profileUpdateMessage'),
    });
    
    onClose();
    } catch (error) {
      console.error('Save error:', error);
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const getUserInitials = (name: string, email: string) => {
    if (name) {
      return name.slice(0, 2).toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-md w-full bg-background/80 backdrop-blur-xl border-0 rounded-3xl shadow-2xl p-0">
          {/* Floating header with gradient */}
          <div className="relative bg-gradient-to-br from-blue-600/20 to-purple-600/20 p-6 pb-4">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm"></div>
            <DialogHeader className="relative">
              <DialogTitle className="text-xl font-bold text-white text-center">
                {t('editProfile')}
              </DialogTitle>
            </DialogHeader>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Avatar section with floating effect */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full opacity-70 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-pulse"></div>
                <Avatar className="relative w-28 h-28 bg-background/80 ring-4 ring-white/10 hover:ring-white/20 transition-all duration-300 transform hover:scale-105">
                  {avatar ? (
                    <AvatarImage src={avatar} alt="Avatar" className="rounded-full" />
                  ) : (
                    <AvatarFallback className="text-white text-2xl font-bold bg-background/80">
                      {getUserInitials(name, email)}
                    </AvatarFallback>
                  )}
                </Avatar>
              </div>
              
              <Button 
                variant="outline" 
                size="sm"
                className="bg-white/5 backdrop-blur-sm border-white/10 text-white hover:bg-white/10 hover:border-white/20 rounded-2xl px-6 py-2 transition-all duration-300 transform hover:scale-105"
                onClick={() => document.getElementById('avatar-upload')?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                {uploading ? t('uploading') : t('selectFromGallery')}
              </Button>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
                disabled={uploading}
              />
            </div>

            {/* Form fields with floating effect */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-white/80 text-sm font-medium">
                  {t('name')}
                </Label>
                <Input
                  id="name"
                  textType="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('namePlaceholder')}
                  className="bg-white/5 backdrop-blur-sm border-white/10 text-white placeholder-white/50 rounded-2xl h-12 px-4 transition-all duration-300 focus:bg-white/10 focus:border-white/30"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/80 text-sm font-medium">
                  {t('email')}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('emailPlaceholder')}
                  className="bg-white/5 backdrop-blur-sm border-white/10 text-white placeholder-white/50 rounded-2xl h-12 px-4 transition-all duration-300 focus:bg-white/10 focus:border-white/30"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio" className="text-white/80 text-sm font-medium">
                  {t('Bio')}
                </Label>
                <textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={language === 'es' ? 'Escribe algo sobre ti... 😊' : 'Write something about yourself... 😊'}
                  className="bg-white/5 backdrop-blur-sm border-white/10 text-white placeholder-white/50 rounded-2xl px-4 py-3 min-h-[100px] transition-all duration-300 focus:bg-white/10 focus:border-white/30 resize-none w-full border flex"
                  autoCorrect="on"
                  autoCapitalize="sentences"
                  spellCheck={true}
                  maxLength={500}
                  style={{
                    fontFamily: 'system-ui, -apple-system, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'
                  }}
                />
                <div className="text-xs text-white/50 text-right">
                  {bio.length}/500 символов
                </div>
              </div>

              {/* Change Password Button with floating effect */}
              <div className="space-y-2">
                <Label className="text-white/80 text-sm font-medium">{t('password')}</Label>
                <Button
                  onClick={() => setIsChangePasswordOpen(true)}
                  variant="outline"
                  className="w-full bg-white/5 backdrop-blur-sm border-white/10 text-white hover:bg-white/10 hover:border-white/20 rounded-2xl h-12 transition-all duration-300 transform hover:scale-[1.02]"
                >
                  <Key className="w-4 h-4 mr-2" />
                  {t('changePassword')}
                </Button>
              </div>
            </div>

            {/* Action buttons with floating effect */}
            <div className="flex space-x-3 pt-2">
              <Button
                onClick={handleSave}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-2xl h-12 font-medium transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl"
                disabled={saving || uploading}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('saving')}
                  </>
                ) : (
                  t('saveChanges')
                )}
              </Button>
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1 bg-white/5 backdrop-blur-sm border-white/10 text-white hover:bg-white/10 hover:border-white/20 rounded-2xl h-12 font-medium transition-all duration-300 transform hover:scale-[1.02]"
                disabled={saving || uploading}
              >
                {t('cancel')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ChangePasswordDialog
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </>
  );
};

export default EditProfileDialog;
