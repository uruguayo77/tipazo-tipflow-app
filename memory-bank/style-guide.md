# RADAR App Style Guide

## 🎨 **Design System Overview**

RADAR App использует **dark-first** дизайн-систему с акцентом на безопасность, читаемость и мобильную производительность.

### **🏗️ Tech Stack**
- **UI Framework**: shadcn/ui + Tailwind CSS + MUI (hybrid)
- **Styling**: CSS Variables + Tailwind utilities
- **Icons**: Lucide React + MUI Icons
- **Animations**: Framer Motion

---

## 🎨 **Color Palette**

### **Primary Colors**
```css
/* Main Colors */
--background: hsl(207, 14%, 12%)     /* #1e2327 - Main background */
--foreground: hsl(0, 0%, 100%)       /* #ffffff - Primary text */
--primary: hsl(0, 85%, 60%)          /* #f3533b - Primary accent (red) */

/* UI Elements */
--card: hsl(207, 14%, 15%)           /* #24292e - Card backgrounds */
--border: hsl(207, 14%, 20%)         /* #30363d - Borders */
--input: hsl(207, 14%, 20%)          /* #30363d - Input backgrounds */
--muted: hsl(207, 14%, 15%)          /* #24292e - Muted elements */
--muted-foreground: hsl(0, 0%, 100%) /* #ffffff - Muted text */
```

### **Status Colors**
```css
/* Safety Colors */
--danger: #DC2626          /* Red - Dangerous incidents */
--warning: #F59E0B         /* Orange - Warning incidents */  
--success: #10B981         /* Green - Safe/completed */

/* Utility Colors */
--dark: #000000            /* Pure black */
--dark-light: #1F1F1F      /* Light black */
```

### **Semantic Usage**
- **Primary Red (#f3533b)**: CTAs, active states, danger alerts
- **Background Dark (#1e2327)**: Main app background  
- **Card Dark (#24292e)**: Component backgrounds
- **White (#ffffff)**: Primary text, icons

---

## 📝 **Typography**

### **Font Stack**
```css
font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif;
```

### **Scale & Usage**
```css
/* Headings */
h1: font-size: 1.5rem; font-weight: 600;    /* Component titles */
h2: font-size: 1.25rem; font-weight: 600;   /* Section headers */
h3: font-size: 1.125rem; font-weight: 500;  /* Subsection headers */

/* Body Text */
body: font-size: 1rem; line-height: 1.5;    /* Primary text */
small: font-size: 0.875rem;                 /* Helper text */

/* Mobile Optimization */
input: font-size: 16px; /* Prevents iOS zoom */
```

---

## 🧩 **Component Patterns**

### **Cards & Containers**
```css
/* Standard Card */
.card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 0.5rem;
  padding: 1.5rem;
}

/* Neumorphism Card (RADAR Style) */
.profile-card-neumorph {
  background: #1e2327;
  box-shadow: inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34;
  border: 1px solid #23272b;
  border-radius: 14px;
}
```

### **Buttons**
```css
/* Primary Button */
.btn-primary {
  background: var(--primary);
  color: white;
  border-radius: 0.375rem;
  padding: 0.5rem 1rem;
  font-weight: 500;
}

/* Secondary Button */
.btn-secondary {
  background: var(--secondary);
  color: var(--secondary-foreground);
  border: 1px solid var(--border);
}

/* Touch-friendly minimum */
min-height: 44px; /* Mobile touch target */
```

### **Inputs & Forms**
```css
/* Standard Input */
.input {
  background: var(--background);
  border: 1px solid var(--border);
  border-radius: 0.375rem;
  padding: 0.5rem 0.75rem;
  color: var(--foreground);
  font-size: 16px; /* iOS zoom prevention */
}

/* Focus States */
.input:focus {
  border-color: var(--ring);
  box-shadow: 0 0 0 2px var(--ring);
}
```

---

## 🔀 **Interactive States**

### **Hover & Focus**
```css
/* Hover Opacity */
.interactive:hover {
  opacity: 0.8;
  transition: opacity 0.2s ease;
}

/* Focus Ring */
.focusable:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
```

### **Toggle Switches**
```css
/* Switch Component */
.switch-checked {
  background: var(--primary); /* Red when ON */
}

.switch-unchecked {
  background: var(--input); /* Dark when OFF */
}
```

---

## 📱 **Mobile Optimizations**

### **Touch Targets**
```css
/* Minimum touch target size */
min-height: 44px;
min-width: 44px;

/* Touch-friendly spacing */
margin: 0.5rem 0;
```

### **Performance**
```css
/* Hardware acceleration */
transform: translateZ(0);
-webkit-backface-visibility: hidden;
will-change: transform;

/* Smooth interactions */
touch-action: manipulation;
-webkit-tap-highlight-color: transparent;
```

---

## 🎭 **Animation Guidelines**

### **Easing Functions**
```css
/* Standard transitions */
transition: all 0.2s cubic-bezier(0.25, 0.8, 0.25, 1);

/* Smooth animations */
animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
```

### **Common Animations**
```css
/* Fade In */
@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Ripple Effect */
@keyframes ripple {
  0% { opacity: 0; transform: scale(0); }
  50% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.5); }
}
```

---

## ♿ **Accessibility Standards**

### **Color Contrast**
- **Text on Background**: 4.5:1 minimum ratio
- **Large Text**: 3:1 minimum ratio
- **Focus Indicators**: High contrast outlines

### **Interactive Elements**
```css
/* Keyboard navigation */
.focusable:focus-visible {
  outline: 2px solid var(--ring);
}

/* Screen reader support */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

---

## 🎯 **Component Guidelines**

### **NotificationSettings Specific**
```css
/* Group Headers */
.notification-group-header {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--foreground);
  margin-bottom: 1rem;
}

/* Toggle Rows */
.notification-toggle-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

/* Toggle Labels */
.notification-toggle-label {
  font-size: 1rem;
  font-weight: 500;
  color: var(--foreground);
}

/* Toggle Descriptions */
.notification-toggle-description {
  font-size: 0.875rem;
  color: var(--muted-foreground);
  margin-top: 0.25rem;
}
```

---

## 📋 **Usage Rules**

### **DO's**
- ✅ Use CSS variables for all colors
- ✅ Maintain minimum 44px touch targets
- ✅ Include hover/focus states
- ✅ Test on mobile devices
- ✅ Use Inter font with fallbacks

### **DON'Ts**
- ❌ Hard-code color values
- ❌ Use font-size < 16px on inputs
- ❌ Forget accessibility attributes
- ❌ Skip mobile testing
- ❌ Mix design systems unnecessarily

---

## 🔧 **Technical Implementation**

### **Recommended Approach for NotificationSettings**
```typescript
// Use shadcn/ui components as base
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'

// Apply RADAR theme via Tailwind classes
className="bg-card text-card-foreground border-border"
```

### **Responsive Breakpoints**
```css
/* Mobile first approach */
@media (max-width: 767px) { /* Mobile */ }
@media (min-width: 768px) { /* Tablet+ */ }
@media (min-width: 1024px) { /* Desktop+ */ }
```

---

*This style guide ensures consistency with RADAR App's existing design system while providing clear guidelines for new component development.* 