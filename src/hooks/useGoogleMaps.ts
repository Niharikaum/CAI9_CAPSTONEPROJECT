import { useEffect, useState } from 'react';

interface GoogleMapsConfig {
  center: { lat: number; lng: number };
  zoom: number;
  region: string;
}

const INDIA_CONFIG: GoogleMapsConfig = {
  center: { lat: 20.5937, lng: 78.9629 }, // Center of India
  zoom: 6,
  region: 'IN'
};

/**
 * A safe hook that only loads Google Maps if an API key is provided via Vite env.
 * When no key is present this becomes a harmless no-op so the app can fall back
 * to browser geolocation + backend services.
 */
export const useGoogleMaps = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const key = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
    if (!key) {
      // No key: intentionally do nothing. The app should fall back.
      setIsLoaded(false);
      setError(null);
      return;
    }

    // Lazy-load the Google Maps loader only in environments with a key.
    // Importing `@googlemaps/js-api-loader` dynamically avoids bundling the library
    // when the key is not present.
    (async () => {
      try {
        const { Loader } = await import('@googlemaps/js-api-loader');
        const loader = new Loader({
          apiKey: key,
          version: 'weekly',
          libraries: ['places', 'geometry'],
          region: INDIA_CONFIG.region,
          language: 'en-IN'
        });

        await loader.load();
        setIsLoaded(true);
        setError(null);
      } catch (err) {
        console.error('Google Maps loading error:', err);
        setError('Failed to load Google Maps');
        setIsLoaded(false);
      }
    })();
  }, []);

  const createMap = (element: HTMLElement, options?: Partial<GoogleMapsConfig>) => {
    if (!isLoaded || !(window as any).google) {
      throw new Error('Google Maps is not configured or failed to load.');
    }

    const config = { ...INDIA_CONFIG, ...options };
    return new (window as any).google.maps.Map(element, {
      center: config.center,
      zoom: config.zoom,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false
    });
  };

  return {
    isLoaded,
    error,
    createMap,
    config: INDIA_CONFIG
  };
};