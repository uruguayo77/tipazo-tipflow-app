import React from 'react';

export const FloatingModal = ({ open, onClose, title, children }: { open: boolean, onClose: () => void, title: string, children: React.ReactNode }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-dark rounded-2xl shadow-2xl max-w-lg w-full p-6 relative animate-in slide-in-from-bottom-8">
        <button
          className="absolute top-3 right-3 text-xl text-muted-foreground hover:text-danger"
          onClick={onClose}
          aria-label="Закрыть"
        >×</button>
        <h2 className="text-xl font-bold mb-4">{title}</h2>
        <div className="overflow-y-auto max-h-[60vh] text-sm text-muted-foreground">
          {children}
        </div>
      </div>
    </div>
  );
}; 