'use client';

import { clientApi } from './clientApi';

type FirebaseMessagePayload = {
  notification?: { title?: string; body?: string };
  data?: Record<string, string>;
};

type FirebaseMessaging = {
  getToken(options?: { vapidKey?: string; serviceWorkerRegistration?: ServiceWorkerRegistration }): Promise<string>;
  deleteToken(): Promise<boolean>;
  onMessage(callback: (payload: FirebaseMessagePayload) => void): () => void;
};

type FirebaseCompat = {
  apps: unknown[];
  initializeApp(config: Record<string, string>): unknown;
  messaging(): FirebaseMessaging;
};

declare global {
  interface Window {
    firebase?: FirebaseCompat;
  }
}

const DEVICE_ID_KEY = 'worthmarket_web_device_id';
const FIREBASE_SDK_VERSION = '12.4.0';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyBfJQx-AjDplCQmNsOw-QnnNoeRPOGobeQ',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'worthmarketresearch.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'worthmarketresearch',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'worthmarketresearch.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '451282373660',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:451282373660:web:3d3d073f083fd74dca63d9',
};

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      if (window.firebase) resolve();
      else existing.addEventListener('load', () => resolve(), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Unable to load Firebase SDK: ${src}`));
    document.head.appendChild(script);
  });
}

async function getMessaging(): Promise<FirebaseMessaging | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) {
    return null;
  }

  await loadScript(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app-compat.js`);
  await loadScript(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-messaging-compat.js`);

  if (!window.firebase) return null;
  if (window.firebase.apps.length === 0) window.firebase.initializeApp(firebaseConfig);
  return window.firebase.messaging();
}

export function getWebDeviceId(): string {
  if (typeof window === 'undefined') return '';
  const existing = localStorage.getItem(DEVICE_ID_KEY);
  if (existing) return existing;

  const id = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(DEVICE_ID_KEY, id);
  return id;
}

export async function initializeWebPush(
  onMessage: (payload: FirebaseMessagePayload) => void
): Promise<(() => void) | undefined> {
  try {
    const messaging = await getMessaging();
    if (!messaging) return undefined;

    let permission = Notification.permission;
    if (permission === 'default') permission = await Notification.requestPermission();
    if (permission !== 'granted') return undefined;

    const workerConfig = new URLSearchParams(firebaseConfig).toString();
    const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${workerConfig}`);
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    const token = await messaging.getToken({
      ...(vapidKey ? { vapidKey } : {}),
      serviceWorkerRegistration: registration,
    });

    if (token) {
      await clientApi('/device-notification-token', {
        method: 'PUT',
        body: JSON.stringify({ platform: 'web', device_id: getWebDeviceId(), token }),
      });
    }

    return messaging.onMessage(onMessage);
  } catch (error) {
    console.warn('Web push initialization skipped:', error);
    return undefined;
  }
}

export async function deleteWebPushToken(): Promise<void> {
  const deviceId = getWebDeviceId();
  try {
    await clientApi('/device-notification-token', {
      method: 'DELETE',
      body: JSON.stringify({ platform: 'web', device_id: deviceId }),
    });
  } catch {}

  try {
    const messaging = await getMessaging();
    await messaging?.deleteToken();
  } catch {}
}
