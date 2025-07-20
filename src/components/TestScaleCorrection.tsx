import React, { useState } from 'react';
import { motion } from 'framer-motion';

const TestScaleCorrection: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOpen = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
      <motion.div
        layout
        data-open={isOpen}
        initial={{ borderRadius: '50px' }}
        animate={{
          width: isOpen ? 400 : 100,
          height: isOpen ? 200 : 100,
          borderRadius: isOpen ? '20px' : '50px'
        }}
        transition={{
          type: "spring",
          damping: 20,
          stiffness: 300
        }}
        className="flex items-center justify-center bg-gray-200 cursor-pointer"
        onClick={toggleOpen}
      >
        <motion.div
          layout
          className="w-10 h-10 rounded-full bg-pink-500"
          transition={{
            type: "spring",
            damping: 20,
            stiffness: 300
          }}
        />
      </motion.div>
      
      <div className="absolute bottom-10 text-white text-center">
        <p>Кликните на элемент для демонстрации scale correction</p>
        <p className="text-sm text-gray-400 mt-2">
          Состояние: {isOpen ? 'Открыто' : 'Закрыто'}
        </p>
      </div>
    </div>
  );
};

export default TestScaleCorrection; 