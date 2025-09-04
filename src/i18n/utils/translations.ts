import { SupportedLanguage } from '../types';
import { en } from '../locales/en';
import { es } from '../locales/es';

// РџРѕР»СѓС‡Р°РµРј РїРµСЂРµРІРѕРґС‹ Р±РµР· РёСЃРїРѕР»СЊР·РѕРІР°РЅРёСЏ React hooks РґР»СЏ РёСЃРїРѕР»СЊР·РѕРІР°РЅРёСЏ РІ СЃРµСЂРІРёСЃР°С…
const translations = {
  en,
  es,
};

// РЈС‚РёР»РёС‚Р° РґР»СЏ РїРѕР»СѓС‡РµРЅРёСЏ С‚РµРєСѓС‰РµРіРѕ СЏР·С‹РєР°
export const getCurrentLanguage = (): SupportedLanguage => {
  const savedLanguage = localStorage.getItem('language') as SupportedLanguage;
  if (savedLanguage && ['en', 'es'].includes(savedLanguage)) {
    return savedLanguage;
  }
  return 'en'; // РџРѕ СѓРјРѕР»С‡Р°РЅРёСЋ Р°РЅРіР»РёР№СЃРєРёР№
};

// РЈС‚РёР»РёС‚Р° РґР»СЏ РїРµСЂРµРІРѕРґР° Р±РµР· hooks
export const translateText = (key: string, options?: Record<string, string | number>): string => {
  const language = getCurrentLanguage();
  const locale = translations[language];
  
  // РџРѕРґРґРµСЂР¶РєР° РІР»РѕР¶РµРЅРЅС‹С… РєР»СЋС‡РµР№ С‚РёРїР° "notifications.dangerZone.entryTitle.level5"
  const keys = key.split('.');
  let value: any = locale;
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      console.warn(`[i18n] Translation not found: ${key} for language: ${language}`);
      return key;
    }
  }
  
  if (typeof value === 'string') {
    return interpolateString(value, options);
  }
  
  console.warn(`[i18n] Translation not found: ${key} for language: ${language}`);
  return key;
};

// РРЅС‚РµСЂРїРѕР»СЏС†РёСЏ СЃС‚СЂРѕРє СЃ РїРµСЂРµРјРµРЅРЅС‹РјРё
const interpolateString = (str: string, options?: Record<string, string | number>): string => {
  if (!options) return str;
  
  return str.replace(/\{(\w+)\}/g, (match, key) => {
    return key in options ? String(options[key]) : match;
  });
};

// РЎРїРµС†РёР°Р»СЊРЅС‹Рµ СѓС‚РёР»РёС‚С‹ РґР»СЏ danger zone СѓРІРµРґРѕРјР»РµРЅРёР№
export class DangerZoneTranslations {
  static getEntryTitle(riskLevel: number): string {
    return translateText(`notifications.dangerZone.entryTitle.level${riskLevel}`);
  }
  
  static getProximityTitle(riskLevel: number): string {
    return translateText(`notifications.dangerZone.proximityTitle.level${riskLevel}`);
  }
  
  static getEntryMessage(zoneName: string): string {
    return translateText('notifications.dangerZone.entryMessage', { zoneName });
  }
  
  static getProximityMessage(zoneName: string, distance: number): string {
    return translateText('notifications.dangerZone.proximityMessage', { 
      zoneName, 
      distance: distance.toString() 
    });
  }
  
  static getPredictiveTitle(): string {
    return translateText('notifications.dangerZone.predictiveTitle');
  }
  
  static getPredictiveMessage(zoneName: string, riskLevel: number): string {
    return translateText('notifications.dangerZone.predictiveMessage', { 
      zoneName, 
      riskLevel: riskLevel.toString() 
    });
  }
  
  static getNearByText(zoneName: string): string {
    return translateText('notifications.dangerZone.nearBy', { zoneName });
  }
  
  static getDirectionToText(zoneName: string): string {
    return translateText('notifications.dangerZone.directionTo', { zoneName });
  }
  
  static getBasicActions(): string[] {
    const actions: string[] = [];
    for (let i = 0; i < 10; i++) { // РњР°РєСЃРёРјСѓРј 10 РґРµР№СЃС‚РІРёР№
      const action = translateText(`dangerZone.actions.basic.${i}`);
      if (action && action !== `dangerZone.actions.basic.${i}`) {
        actions.push(action);
      } else {
        break;
      }
    }
    return actions;
  }
  
  static getHighRiskActions(isInside: boolean): string[] {
    const actionType = isInside ? 'inside' : 'approaching';
    const actions: string[] = [];
    for (let i = 0; i < 10; i++) { // РњР°РєСЃРёРјСѓРј 10 РґРµР№СЃС‚РІРёР№
      const action = translateText(`dangerZone.actions.highRisk.${actionType}.${i}`);
      if (action && action !== `dangerZone.actions.highRisk.${actionType}.${i}`) {
        actions.push(action);
      } else {
        break;
      }
    }
    return actions;
  }
  
  static getModerateActions(): string[] {
    const actions: string[] = [];
    for (let i = 0; i < 10; i++) { // РњР°РєСЃРёРјСѓРј 10 РґРµР№СЃС‚РІРёР№
      const action = translateText(`dangerZone.actions.moderate.${i}`);
      if (action && action !== `dangerZone.actions.moderate.${i}`) {
        actions.push(action);
      } else {
        break;
      }
    }
    return actions;
  }
  
  static getPredictiveActions(): string[] {
    const actions: string[] = [];
    for (let i = 0; i < 10; i++) { // РњР°РєСЃРёРјСѓРј 10 РґРµР№СЃС‚РІРёР№
      const action = translateText(`dangerZone.actions.predictive.${i}`);
      if (action && action !== `dangerZone.actions.predictive.${i}`) {
        actions.push(action);
      } else {
        break;
      }
    }
    return actions;
  }
  
  static getTimeSpecificActions(timeType: 'night' | 'evening'): string[] {
    const actions: string[] = [];
    for (let i = 0; i < 10; i++) { // РњР°РєСЃРёРјСѓРј 10 РґРµР№СЃС‚РІРёР№
      const action = translateText(`dangerZone.actions.timeSpecific.${timeType}.${i}`);
      if (action && action !== `dangerZone.actions.timeSpecific.${timeType}.${i}`) {
        actions.push(action);
      } else {
        break;
      }
    }
    return actions;
  }

  static getApproachingTitle(riskLevel: number): string {
    return translateText(`notifications.dangerZone.approachingTitle.level${riskLevel}`);
  }

  static getCloserTitle(riskLevel: number): string {
    return translateText(`notifications.dangerZone.closerTitle.level${riskLevel}`);
  }

  static getWarningTitle(riskLevel: number): string {
    return translateText(`notifications.dangerZone.warningTitle.level${riskLevel}`);
  }

  static getCriticalTitle(riskLevel: number): string {
    return translateText(`notifications.dangerZone.criticalTitle.level${riskLevel}`);
  }

  static getApproachingMessage(zoneName: string, distance: number): string {
    return translateText('notifications.dangerZone.approachingMessage', { zoneName, distance });
  }

  static getCloserMessage(zoneName: string, distance: number): string {
    return translateText('notifications.dangerZone.closerMessage', { zoneName, distance });
  }

  static getWarningMessage(zoneName: string, distance: number): string {
    return translateText('notifications.dangerZone.warningMessage', { zoneName, distance });
  }

  static getCriticalMessage(zoneName: string, distance: number): string {
    return translateText('notifications.dangerZone.criticalMessage', { zoneName, distance });
  }

  // NEW: Unified notification methods with call-to-action
  static getInsideTitle(): string {
    return translateText('notifications.dangerZone.insideTitle');
  }
  
  static getInsideMessage(): string {
    return translateText('notifications.dangerZone.insideMessage');
  }
  
  static getNearTitle(): string {
    return translateText('notifications.dangerZone.nearTitle');
  }
  
  static getNearMessage(): string {
    return translateText('notifications.dangerZone.nearMessage');
  }
  
  static getExitTitle(): string {
    return translateText('notifications.dangerZone.exitTitle');
  }

  static getExitMessage(): string {
    return translateText('notifications.dangerZone.exitMessage');
  }
  
  static getCallToAction(): string {
    return translateText('notifications.dangerZone.callToAction');
  }
} 
