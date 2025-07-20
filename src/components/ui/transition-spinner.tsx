import React from 'react';

interface TransitionSpinnerProps {
  className?: string;
}

export const TransitionSpinner: React.FC<TransitionSpinnerProps> = ({ className = '' }) => {
  return (
    <div className={`fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-50 ${className}`}>
      <div className="semipolar-spinner">
        <div className="ring"></div>
        <div className="ring"></div>
        <div className="ring"></div>
        <div className="ring"></div>
        <div className="ring"></div>
      </div>
    </div>
  );
}; 