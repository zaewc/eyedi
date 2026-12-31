import * as SecureStore from 'expo-secure-store';

const KEY_PIN = 'mobileid.pin';

export async function hasPin() {
  return !!(await SecureStore.getItemAsync(KEY_PIN));
}

export async function savePin(pin: string) {
  await SecureStore.setItemAsync(KEY_PIN, pin);
}

export async function matchesPin(pin: string) {
  return (await SecureStore.getItemAsync(KEY_PIN)) === pin;
}

export async function clearPin() {
  await SecureStore.deleteItemAsync(KEY_PIN);
}
