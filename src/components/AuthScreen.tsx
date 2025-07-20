import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GalleryVerticalEnd } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { LoginForm } from './login-form';
import LanguageToggle from './LanguageToggle';
import { SemipolarSpinner } from '@/components/ui/semipolar-spinner';

const AuthScreen = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [loading, setLoading] = React.useState(true);

  useEffect(() => {
    // Проверяем, если пользователь уже авторизован
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate('/main');
      }
      setLoading(false);
    };
    checkUser();

    // Слушаем изменения состояния авторизации
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate('/main');
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  return (
    <div className="min-h-svh bg-gradient-to-br from-dark to-dark-light flex flex-col items-center justify-center gap-6 p-6 md:p-10">

      {loading && (
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="text-center">
            <SemipolarSpinner size={60} color="#ff1d5e" className="mb-4" />
            <p className="text-white text-sm">{t('auth.authenticating')}</p>
          </div>
        </div>
      )}

      <div className="flex w-full max-w-sm flex-col gap-6">
        <LoginForm />
      </div>
    </div>
  );
};

export default AuthScreen;
