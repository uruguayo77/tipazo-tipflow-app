import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface ChangePasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const ChangePasswordDialog: React.FC<ChangePasswordDialogProps> = ({
  isOpen,
  onClose
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

  // Password validation function
  const validatePassword = (password: string) => {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push(t('passwordMinLength'));
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push(t('passwordUppercase'));
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push(t('passwordLowercase'));
    }
    
    if (!/[0-9]/.test(password)) {
      errors.push(t('passwordNumber'));
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push(t('passwordSpecial'));
    }
    
    return errors;
  };

  const handlePasswordChange = (value: string) => {
    setNewPassword(value);
    setPasswordErrors(validatePassword(value));
  };

  const handleSave = async () => {
    if (!user) {
      toast({
        title: t('errorTitle'),
        description: 'User not authenticated',
        variant: 'destructive',
      });
      return;
    }

    // Validation
    if (!newPassword.trim()) {
      toast({
        title: t('errorTitle'),
        description: t('fillAllFields'),
        variant: 'destructive',
      });
      return;
    }

    // Password strength validation
    const errors = validatePassword(newPassword);
    if (errors.length > 0) {
      toast({
        title: t('validationError'),
        description: errors.join('. '),
        variant: 'destructive',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: t('validationError'),
        description: t('passwordsNotMatch'),
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);

      // Update password using Supabase Auth
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        console.error('Password update error:', error);
        toast({
          title: t('errorTitle'),
          description: error.message,
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: t('passwordChanged'),
        description: t('passwordChangedMessage'),
      });
      
      // Clear fields and close
      handleClose();
    } catch (error) {
      console.error('Password change error:', error);
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    setPasswordErrors([]);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-white">{t('changePassword')}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* New Password */}
          <div>
            <Label htmlFor="newPassword" className="text-white">
              {t('newPassword')}
            </Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => handlePasswordChange(e.target.value)}
                placeholder={t('passwordPlaceholder')}
                className="bg-dark border-border text-white pr-10"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute inset-y-0 right-0 flex items-center justify-center w-10 text-gray-400 hover:text-gray-600"
                disabled={loading}
              >
                {showNewPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {passwordErrors.length > 0 && (
              <div className="text-sm text-red-400 mt-1">
                {passwordErrors.map((error, index) => (
                  <div key={index}>• {error}</div>
                ))}
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <Label htmlFor="confirmPassword" className="text-white">
              {t('confirmNewPassword')}
            </Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('confirmPasswordPlaceholder')}
                className="bg-dark border-border text-white pr-10"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 flex items-center justify-center w-10 text-gray-400 hover:text-gray-600"
                disabled={loading}
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {confirmPassword && newPassword !== confirmPassword && (
              <div className="text-sm text-red-400 mt-1">
                {t('passwordsNotMatch')}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            <Button
              onClick={handleSave}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              disabled={loading || passwordErrors.length > 0}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('saving')}
                </>
              ) : (
                t('saveChanges')
              )}
            </Button>
            <Button
              onClick={handleClose}
              variant="outline"
              className="flex-1 border-border text-white"
              disabled={loading}
            >
              {t('cancel')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChangePasswordDialog;
