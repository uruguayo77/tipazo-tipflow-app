import * as React from "react"
import { cn } from "@/lib/utils"

export interface OptimizedInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  // Новые пропсы для настройки мобильного поведения
  enableMobileFeatures?: boolean;
  textType?: 'email' | 'password' | 'search' | 'name' | 'text' | 'username';
}

export const OptimizedInput = React.memo(
  React.forwardRef<HTMLInputElement, OptimizedInputProps>(
    ({ className, type, enableMobileFeatures, textType, ...props }, ref) => {
      // Оптимизированный обработчик изменений
      const handleChange = React.useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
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
        const fieldType = textType || type;
        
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
        <input
          type={type}
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
            "touch-manipulation will-change-auto",
            className
          )}
          ref={ref}
          onChange={handleChange}
          autoComplete={props.autoComplete || (type === "email" ? "email" : type === "password" ? "current-password" : "on")}
          autoCorrect={mobileSettings.autoCorrect as any}
          autoCapitalize={mobileSettings.autoCapitalize as any}
          spellCheck={mobileSettings.spellCheck}
          inputMode={type === "email" ? "email" : type === "tel" ? "tel" : type === "number" ? "numeric" : type === "search" ? "search" : "text"}
          style={{
            WebkitTapHighlightColor: 'transparent',
            WebkitAppearance: 'none',
            transform: 'translateZ(0)',
            // Улучшения для мобильного удаления текста
            WebkitUserSelect: 'text',
            userSelect: 'text',
            ...props.style,
          }}
          {...props}
        />
      )
    }
  )
)
OptimizedInput.displayName = "OptimizedInput" 