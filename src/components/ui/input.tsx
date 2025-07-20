import * as React from "react"

import { cn } from "@/lib/utils"

export interface InputProps extends React.ComponentProps<"input"> {
  // Новые пропсы для настройки мобильного поведения
  enableMobileFeatures?: boolean;
  textType?: 'email' | 'password' | 'search' | 'name' | 'text' | 'username';
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, enableMobileFeatures, textType, ...props }, ref) => {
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
          // Mobile optimizations for better performance
          "touch-manipulation",
          className
        )}
        ref={ref}
        // Mobile input optimizations
        autoComplete={props.autoComplete || (type === "email" ? "email" : type === "password" ? "current-password" : "on")}
        autoCorrect={mobileSettings.autoCorrect as any}
        autoCapitalize={mobileSettings.autoCapitalize as any}
        spellCheck={mobileSettings.spellCheck}
        // Performance optimizations
        inputMode={type === "email" ? "email" : type === "tel" ? "tel" : type === "number" ? "numeric" : type === "search" ? "search" : "text"}
        style={{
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
Input.displayName = "Input"

export { Input }
