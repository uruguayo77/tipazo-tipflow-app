
import React from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { Languages } from 'lucide-react';

const LanguageToggle = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
      className="text-white hover:bg-dark-light relative"
    >
      <Languages className="w-5 h-5" />
      <span className="absolute -bottom-1 -right-1 text-xs font-bold bg-danger rounded px-1 py-0.5 min-w-[16px] h-4 flex items-center justify-center">
        {language === 'en' ? 'EN' : 'ES'}
      </span>
    </Button>
  );
};

export default LanguageToggle;
