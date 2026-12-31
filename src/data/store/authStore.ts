import { create } from 'zustand';
import { clearPin, hasPin, matchesPin, savePin } from './pinStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_ONBOARDED = 'mobileid.onboarded';
const KEY_BIOMETRIC = 'mobileid.biometric';

interface AuthState {
  hydrated: boolean;
  onboarded: boolean;
  hasPin: boolean;
  biometricEnabled: boolean;
  unlocked: boolean;

  hydrate: () => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  setOnboarded: () => Promise<void>;
  setBiometric: (enabled: boolean) => Promise<void>;
  unlock: () => void;
  lock: () => void;
  reset: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  hydrated: false,
  onboarded: false,
  hasPin: false,
  biometricEnabled: false,
  unlocked: false,

  async hydrate() {
    const [onboarded, biometric, pinExists] = await Promise.all([
      AsyncStorage.getItem(KEY_ONBOARDED),
      AsyncStorage.getItem(KEY_BIOMETRIC),
      hasPin().catch(() => false),
    ]);
    set({
      hydrated: true,
      onboarded: onboarded === 'true',
      hasPin: pinExists,
      biometricEnabled: biometric === 'true',
    });
  },

  async setPin(pin: string) {
    await savePin(pin);
    set({ hasPin: true });
  },

  async verifyPin(pin: string) {
    return matchesPin(pin).catch(() => false);
  },

  async setOnboarded() {
    await AsyncStorage.setItem(KEY_ONBOARDED, 'true');
    set({ onboarded: true });
  },

  async setBiometric(enabled: boolean) {
    await AsyncStorage.setItem(KEY_BIOMETRIC, enabled ? 'true' : 'false');
    set({ biometricEnabled: enabled });
  },

  unlock() {
    set({ unlocked: true });
  },

  lock() {
    set({ unlocked: false });
  },

  async reset() {
    await clearPin().catch(() => {});
    await AsyncStorage.multiRemove([KEY_ONBOARDED, KEY_BIOMETRIC]);
    set({ onboarded: false, hasPin: false, biometricEnabled: false, unlocked: false });
  },
}));
