import * as React from "react"
import { cn } from "@/lib/utils"

export interface OptimizedTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  // Новые пропсы для настройки мобильного поведения
  enableMobileFeatures?: boolean;
  textType?: 'comment' | 'message' | 'bio' | 'description' | 'search' | 'text';
}

export const OptimizedTextarea = React.memo(
  React.forwardRef<HTMLTextAreaElement, OptimizedTextareaProps>(
    ({ className, enableMobileFeatures, textType, ...props }, ref) => {
      // Оптимизированный обработчик изменений
      const handleChange = React.useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
        props.onChange?.(e)
      }, [props.onChange])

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
        switch (textType) {
          case 'search':
            return {
              autoCorrect: "on",
              autoCapitalize: "off",
              spellCheck: false
            };
          
          case 'comment':
          case 'message':
          case 'bio':
          case 'description':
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
        <textarea
          className={cn(
            "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation resize-none will-change-auto",
            className
          )}
          ref={ref}
          onChange={handleChange}
          autoComplete={props.autoComplete || "on"}
          autoCorrect={mobileSettings.autoCorrect as any}
          autoCapitalize={mobileSettings.autoCapitalize as any}
          spellCheck={mobileSettings.spellCheck}
          style={{
            WebkitTapHighlightColor: 'transparent',
            WebkitAppearance: 'none',
            transform: 'translateZ(0)',
            // Улучшения для мобильного удаления текста
            WebkitUserSelect: 'text',
            userSelect: 'text',
            // Улучшения для textarea
            lineHeight: '1.5',
            wordWrap: 'break-word',
            ...props.style,
          }}
          {...props}
        />
      )
    }
  )
)
OptimizedTextarea.displayName = "OptimizedTextarea" 