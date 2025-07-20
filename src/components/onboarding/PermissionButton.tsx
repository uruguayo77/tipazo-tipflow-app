import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface PermissionButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

const PermissionButton: React.FC<PermissionButtonProps> = ({
  children,
  onClick,
  disabled = false,
  loading = false,
  className
}) => {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={{ scale: disabled ? 1 : 1.05 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      className={cn(
        'w-full max-w-sm mx-auto px-8 py-4 rounded-2xl font-semibold text-lg',
        'bg-primary text-white shadow-lg',
        'transition-all duration-200',
        'hover:shadow-xl hover:bg-primary/90',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-black',
        className
      )}
    >
      {loading ? (
        <div className="flex items-center justify-center space-x-2">
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span>Loading...</span>
        </div>
      ) : (
        children
      )}
    </motion.button>
  );
};

export default PermissionButton; 