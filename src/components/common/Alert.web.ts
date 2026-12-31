// react-native-web's Alert.alert is a no-op. This app only uses informational alerts.
export const Alert = {
  alert(title: string, message?: string) {
    window.alert([title, message].filter(Boolean).join('\n\n'));
  },
};
