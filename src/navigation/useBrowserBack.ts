import { useEffect } from 'react';
import { Platform } from 'react-native';
import { StackActions, useNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

// Mirror the live stack with opaque keys. Reloads must always start at Splash,
// and browser history must never restore a discarded wallet or registration step.
export default function useBrowserBack() {
  const ref = useNavigationContainerRef<RootStackParamList>();
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let depth = 0;
    const sync = () => {
      const state = ref.getRootState();
      if (!state) return;
      const key = state.routes[state.index].key;
      const delta = state.index - depth;
      depth = state.index;
      if (delta > 0) window.history.pushState({ key }, '');
      else if (delta < 0) window.history.go(delta);
      else window.history.replaceState({ key }, '');
      window.scrollTo(0, 0);
    };
    const back = (event: PopStateEvent) => {
      const state = ref.getRootState();
      const index = state.routes.findIndex(route => route.key === event.state?.key);
      if (index >= 0 && index < state.index) {
        depth = index;
        ref.dispatch(StackActions.pop(state.index - index));
      } else {
        window.history.replaceState({ key: state.routes[state.index].key }, '');
      }
    };

    const unsubscribe = ref.addListener('state', sync);
    window.addEventListener('popstate', back);
    return () => {
      unsubscribe();
      window.removeEventListener('popstate', back);
    };
  }, [ref]);
  return ref;
}
