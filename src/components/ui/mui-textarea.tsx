import React from 'react';
import { TextField, TextFieldProps } from '@mui/material';
import { styled } from '@mui/material/styles';

// Стилизованный TextField для textarea с оптимизациями
const OptimizedTextArea = styled(TextField)(({ theme }) => ({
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
    '& textarea': {
      padding: '10px 12px',
      color: 'var(--foreground)',
      minHeight: '80px',
      resize: 'none',
      // Мобильные оптимизации для устранения лагов
      WebkitTapHighlightColor: 'transparent',
      touchAction: 'manipulation',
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

// ВНИМАНИЕ: Для максимальной производительности используйте OptimizedTextarea из '@/components/ui/optimized-textarea', если не требуется специфический функционал MUI.
interface MUITextareaProps extends Omit<TextFieldProps, 'variant' | 'multiline'> {
  className?: string;
  rows?: number;
}

export const MUITextarea = React.forwardRef<HTMLTextAreaElement, MUITextareaProps>(
  ({ className, rows = 4, ...props }, ref) => {
    return (
      <OptimizedTextArea
        ref={ref}
        variant="outlined"
        size="small"
        fullWidth
        multiline
        rows={rows}
        // Оптимизации для производительности
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        // Предотвращение зума на iOS
        inputProps={{
          style: { fontSize: '16px' },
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

MUITextarea.displayName = 'MUITextarea'; 