"use client";
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const SplashScreen = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Мгновенный переход без задержки - всегда перенаправляем на авторизацию
    // Онбординг теперь происходит после аутентификации
    navigate("/auth");
  }, [navigate]);

  // Возвращаем null, так как компонент сразу перенаправляет
  return null;
};

export default SplashScreen;
