import React from 'react';
import { TextField, TextFieldProps } from '@mui/material';
import { styled } from '@mui/material/styles';

// Стилизованный TextField с оптимизациями для мобильных устройств
const OptimizedTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    backgroundColor: 'var(--background)',
    borderRadius: '6px',
    fontSize: '16px', // Предотвращает зум на iOS
    '& fieldset': {
      borderColor: 'var(--border)',
    },
    '&:hover fieldset': {
      borderColor: 'var(--ring)',
    },
    '&.Mui-focused fieldset': {
      borderColor: 'var(--ring)',
      borderWidth: '2px',
    },
    '& input': {
      padding: '10px 12px',
      color: 'var(--foreground)',
      // Мобильные оптимизации для устранения лагов
      WebkitTapHighlightColor: 'transparent',
      touchAction: 'manipulation',
      // Улучшения для мобильного удаления текста
      WebkitUserSelect: 'text',
      userSelect: 'text',
      '&::placeholder': {
        color: 'var(--muted-foreground)',
        opacity: 1,
      },
    },
  },
  '& .MuiInputLabel-root': {
    color: 'var(--muted-foreground)',
    '&.Mui-focused': {
      color: 'var(--ring)',
    },
  },
}));

interface MUIInputProps extends Omit<TextFieldProps, 'variant'> {
  className?: string;
  // Новые пропсы для настройки мобильного поведения
  enableMobileFeatures?: boolean;
  textType?: 'email' | 'password' | 'search' | 'name' | 'text' | 'username' | 'message';
}

// ВНИМАНИЕ: Для максимальной производительности используйте OptimizedInput из '@/components/ui/optimized-input', если не требуется специфический функционал MUI.
export const MUIInput = React.forwardRef<HTMLInputElement, MUIInputProps>(
  ({ className, enableMobileFeatures, textType, ...props }, ref) => {
    // Интеллектуальные настройки мобильных функций
    const getMobileSettings = () => {
      // Если указан enableMobileFeatures, используем его
      if (enableMobileFeatures !== undefined) {
        return {
          autoCorrect: enableMobileFeatures ? "on" : "off",
          autoCapitalize: enableMobileFeatures ? "sentences" : "off",
          spellCheck: enableMobileFeatures
        };
      }

      // Автоматические настройки на основе типа поля
      const fieldType = textType || props.type;
      
      switch (fieldType) {
        case 'email':
        case 'password':
        case 'username':
          return {
            autoCorrect: "off",
            autoCapitalize: "off", 
            spellCheck: false
          };
        
        case 'name':
          return {
            autoCorrect: "on",
            autoCapitalize: "words",
            spellCheck: true
          };
        
        case 'search':
          return {
            autoCorrect: "on",
            autoCapitalize: "off",
            spellCheck: false
          };
        
        case 'message':
        case 'text':
        default:
          return {
            autoCorrect: "on",
            autoCapitalize: "sentences", 
            spellCheck: true
          };
      }
    };

    const mobileSettings = getMobileSettings();

    return (
      <OptimizedTextField
        ref={ref}
        variant="outlined"
        size="small"
        fullWidth
        // Интеллектуальные мобильные настройки
        autoComplete={props.autoComplete || (props.type === "email" ? "email" : props.type === "password" ? "current-password" : "on")}
        autoCorrect={mobileSettings.autoCorrect as any}
        autoCapitalize={mobileSettings.autoCapitalize as any}
        spellCheck={mobileSettings.spellCheck}
        // Предотвращение зума на iOS
        inputProps={{
          style: { fontSize: '16px' },
          inputMode: props.type === "email" ? "email" : props.type === "tel" ? "tel" : props.type === "number" ? "numeric" : props.type === "search" ? "search" : "text",
          ...props.inputProps,
        }}
        // Оптимизации для мобильных устройств
        InputProps={{
          style: { 
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
          },
          ...props.InputProps,
        }}
        className={className}
        {...props}
      />
    );
  }
);

MUIInput.displayName = 'MUIInput'; 