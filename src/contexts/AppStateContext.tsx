import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

interface AppState {
  isTrafficAnalysisEnabled: boolean;
  isTrafficVisible: boolean;
  isHeatmapVisible: boolean;
  isGeolocationEnabled: boolean;
  userLocation: { lat: number; lng: number } | null;
}

interface AppStateContextType {
  appState: AppState;
  setTrafficAnalysisEnabled: (enabled: boolean) => void;
  setTrafficVisible: (visible: boolean) => void;
  setHeatmapVisible: (visible: boolean) => void;
  setGeolocationEnabled: (enabled: boolean) => void;
  setUserLocation: (location: { lat: number; lng: number } | null) => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

const defaultState: AppState = {
  isTrafficAnalysisEnabled: false,
  isTrafficVisible: false,
  isHeatmapVisible: false,
  isGeolocationEnabled: false,
  userLocation: null,
};

export const AppStateProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [appState, setAppState] = useState<AppState>(defaultState);
  const [isLoaded, setIsLoaded] = useState(false);

  // Определяем, используем ли мы нативную платформу или браузер
  const isNative = Capacitor.isNativePlatform();

  // Функция для сохранения состояния
  const saveState = useCallback(async (newState: AppState) => {
    if (!isLoaded) return; // Не сохраняем пока не загрузили
    
    const stateToSave = {
      isTrafficAnalysisEnabled: newState.isTrafficAnalysisEnabled,
      isTrafficVisible: newState.isTrafficVisible,
      isHeatmapVisible: newState.isHeatmapVisible,
      isGeolocationEnabled: newState.isGeolocationEnabled,
      // userLocation не сохраняем
    };

    try {
      if (isNative) {
        // На нативной платформе используем Capacitor Preferences
        await Preferences.set({
          key: 'appState',
          value: JSON.stringify(stateToSave)
        });
        console.log('🔄 App state saved to Capacitor Preferences:', stateToSave);
      } else {
        // В браузере используем localStorage
        localStorage.setItem('appState', JSON.stringify(stateToSave));
        console.log('🔄 App state saved to localStorage:', stateToSave);
      }
    } catch (error) {
      console.error('❌ Failed to save app state:', error);
    }
  }, [isLoaded, isNative]);

  // Функция для загрузки состояния
  const loadState = useCallback(async () => {
    try {
      let savedStateStr: string | null = null;

      if (isNative) {
        // На нативной платформе используем Capacitor Preferences
        const result = await Preferences.get({ key: 'appState' });
        savedStateStr = result.value;
        console.log('📱 Loading from Capacitor Preferences:', savedStateStr);
      } else {
        // В браузере используем localStorage
        savedStateStr = localStorage.getItem('appState');
        console.log('🌐 Loading from localStorage:', savedStateStr);
      }

      if (savedStateStr) {
        const savedState = JSON.parse(savedStateStr) as Partial<AppState>;
        const loadedState: AppState = {
          ...defaultState,
          ...savedState,
          userLocation: null, // Всегда сбрасываем userLocation
        };
        setAppState(loadedState);
        console.log('✅ App state loaded:', loadedState);
      } else {
        console.log('📝 No saved state found, using defaults');
      }
      setIsLoaded(true);
    } catch (error) {
      console.error('❌ Failed to load app state:', error);
      setIsLoaded(true);
    }
  }, [isNative]);

  // Загружаем состояние при инициализации
  useEffect(() => {
    console.log('🚀 AppStateProvider initializing, isNative:', isNative);
    loadState();
  }, [loadState]);

  // Автосохранение при изменении состояния
  useEffect(() => {
    if (isLoaded) {
      console.log('💾 Auto-saving state:', appState);
      saveState(appState);
    }
  }, [appState, saveState, isLoaded]);

  // Функции для обновления отдельных частей состояния
  const setTrafficAnalysisEnabled = useCallback((enabled: boolean) => {
    console.log('🚗 Setting traffic analysis enabled:', enabled);
    setAppState(prevState => ({ ...prevState, isTrafficAnalysisEnabled: enabled }));
  }, []);

  const setTrafficVisible = useCallback((visible: boolean) => {
    console.log('🚦 Setting traffic visible:', visible);
    setAppState(prevState => ({ ...prevState, isTrafficVisible: visible }));
  }, []);

  const setHeatmapVisible = useCallback((visible: boolean) => {
    console.log('🔥 Setting heatmap visible:', visible);
    setAppState(prevState => ({ ...prevState, isHeatmapVisible: visible }));
  }, []);

  const setGeolocationEnabled = useCallback((enabled: boolean) => {
    console.log('📍 Setting geolocation enabled:', enabled);
    setAppState(prevState => ({ ...prevState, isGeolocationEnabled: enabled }));
  }, []);

  const setUserLocation = useCallback((location: { lat: number; lng: number } | null) => {
    console.log('🌍 Setting user location:', location);
    setAppState(prevState => ({ ...prevState, userLocation: location }));
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        appState,
        setTrafficAnalysisEnabled,
        setTrafficVisible,
        setHeatmapVisible,
        setGeolocationEnabled,
        setUserLocation,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
}; 