import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';
import { Loader2, Edit } from 'lucide-react';
import { motion } from 'framer-motion';

interface UsernameEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentUsername?: string | null;
  onUsernameUpdate: (newUsername: string) => void;
}

const UsernameEditDialog: React.FC<UsernameEditDialogProps> = ({
  isOpen,
  onClose,
  currentUsername,
  onUsernameUpdate
}) => {
  const { user } = useAuth();
  const { t } = useTypedLanguage();
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingUniqueness, setIsCheckingUniqueness] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setUsername(currentUsername || '');
      setValidationError(null);
    }
  }, [isOpen, currentUsername]);

  const validateUsernameFormat = (value: string): boolean => {
    // 3-20 символов, только латинские буквы, цифры и подчеркивание
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    return usernameRegex.test(value);
  };

  const checkUsernameUniqueness = async (value: string): Promise<boolean> => {
    if (!value || value === currentUsername) {
      return true;
    }

    setIsCheckingUniqueness(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', value)
        .limit(1);

      if (error) {
        console.error('Error checking username uniqueness:', error);
        return false;
      }

      return data.length === 0; // Уникальный, если нет записей
    } catch (error) {
      console.error('Error checking username uniqueness:', error);
      return false;
    } finally {
      setIsCheckingUniqueness(false);
    }
  };

  const handleUsernameChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUsername(value);
    setValidationError(null);

    if (value === currentUsername) {
      return;
    }

    // Проверка формата
    if (value && !validateUsernameFormat(value)) {
      setValidationError(t('profile.usernameInvalid'));
      return;
    }

    // Проверка уникальности (с небольшой задержкой)
    if (value.length >= 3) {
      setTimeout(async () => {
        if (username === value) { // Проверяем, что пользователь не изменил поле
          const isUnique = await checkUsernameUniqueness(value);
          if (!isUnique) {
            setValidationError(t('profile.usernameAlreadyTaken'));
          }
        }
      }, 500);
    }
  };

  const handleSave = async () => {
    if (!user || !username.trim()) {
      return;
    }

    // Финальная валидация
    if (!validateUsernameFormat(username)) {
      setValidationError(t('profile.usernameInvalid'));
      return;
    }

    const isUnique = await checkUsernameUniqueness(username);
    if (!isUnique) {
      setValidationError(t('profile.usernameAlreadyTaken'));
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ username: username.trim() })
        .eq('id', user.id);

      if (error) {
        console.error('Error updating username:', error);
        toast({
          title: t('common.error'),
          description: t('profile.errorUpdating'),
          variant: 'destructive',
        });
        return;
      }

      // Успешное обновление
      onUsernameUpdate(username.trim());
      toast({
        title: t('common.success'),
        description: t('profile.usernameUpdated'),
      });
      onClose();
    } catch (error) {
      console.error('Error updating username:', error);
      toast({
        title: t('common.error'),
        description: t('profile.errorUpdating'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setUsername(currentUsername || '');
    setValidationError(null);
    onClose();
  };

  const isValid = username.trim().length >= 3 && 
                  !validationError && 
                  username !== currentUsername &&
                  !isCheckingUniqueness;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#1e2327] border-border/50 rounded-3xl shadow-2xl max-w-md mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-xl font-semibold text-foreground flex items-center gap-2">
              <Edit className="w-5 h-5" />
              {t('profile.usernameEditTitle')}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-6">
            <p className="text-sm text-muted-foreground">
              {t('profile.usernameEditDescription')}
            </p>

            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium">
                {t('profile.usernameLabel')}
              </Label>
              <div className="relative">
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={handleUsernameChange}
                  placeholder={t('profile.usernamePlaceholder')}
                  className={`w-full ${validationError ? 'border-red-500' : ''}`}
                  disabled={isLoading}
                />
                {isCheckingUniqueness && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
              {validationError && (
                <p className="text-sm text-red-500">{validationError}</p>
              )}
              {username && !validationError && !isCheckingUniqueness && (
                <p className="text-sm text-green-500">@{username}</p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleCancel}
                variant="outline"
                className="flex-1"
                disabled={isLoading}
              >
                {t('profile.usernameCancel')}
              </Button>
              <Button
                onClick={handleSave}
                className="flex-1"
                disabled={!isValid || isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('profile.usernameSave')
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};

export default UsernameEditDialog; 