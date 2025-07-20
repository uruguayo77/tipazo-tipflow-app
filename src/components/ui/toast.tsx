import * as React from "react"
import { Alert } from "@heroui/react"
import { cn } from "@/lib/utils"

const AUTO_CLOSE_MS = 4000;

const ToastProvider = ({ children }: { children: React.ReactNode }) => <>{children}</>;

const ToastViewport = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
    ref={ref}
    className={cn(
      "fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]",
      className
    )}
    {...props}
  />
  )
)
ToastViewport.displayName = "ToastViewport"

const variantToColor = {
  default: "default",
  destructive: "danger",
  success: "success",
  warning: "warning",
  info: "primary",
  primary: "primary",
  secondary: "secondary",
} as const;

type ToastProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: keyof typeof variantToColor;
  color?: string;
  className?: string;
};

const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ className, title, description, variant = "default", color, onOpenChange, open = true, ...props }, ref) => {
    const [visible, setVisible] = React.useState(open);
    React.useEffect(() => {
      if (visible) {
        const timer = setTimeout(() => {
          setVisible(false);
          if (onOpenChange) onOpenChange(false);
        }, AUTO_CLOSE_MS);
        return () => clearTimeout(timer);
      }
    }, [visible, onOpenChange]);
    if (!visible) return null;
  return (
      <div ref={ref} className={cn("w-full flex items-center my-3", className)}>
        <Alert
          color={color || variantToColor[variant] || "default"}
          title={title}
          description={description}
          className="!bg-[#1e2327] !text-white"
      {...props}
    />
      </div>
    );
  }
);
Toast.displayName = "Toast"

const ToastAction = () => null;
const ToastClose = () => null;
const ToastTitle = ({ children }: { children: React.ReactNode }) => <>{children}</>;
const ToastDescription = ({ children }: { children: React.ReactNode }) => <>{children}</>;

type ToastActionElement = React.ReactElement<typeof ToastAction>;

export {
  type ToastProps,
  type ToastActionElement,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
}
