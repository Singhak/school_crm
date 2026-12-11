import { useEffect } from 'react';
import {
  getFcmDeviceToken,
  isFirebaseClientConfigured,
  subscribeForegroundMessages,
} from '../services/firebase';
import { saveFCMToken } from '../services/authService';

export default function FCMSetup({ enabled = true }) {
  useEffect(() => {
    if (!enabled || !isFirebaseClientConfigured()) return undefined;

    let active = true;
    let unsubscribe = () => {};

    async function registerFcm() {
      try {
        const fcmToken = await getFcmDeviceToken();
        if (active && fcmToken) {
          await saveFCMToken(fcmToken);
        }
      } catch {
        // Ignore FCM registration errors silently
      }

      try {
        unsubscribe = await subscribeForegroundMessages(() => {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('notifications:updated'));
          }
        });
      } catch {
        // Ignore foreground listener errors
      }
    }

    registerFcm();

    return () => {
      active = false;
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [enabled]);

  return null;
}
