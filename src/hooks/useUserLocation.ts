/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { UserLocation } from '../types';

export function useUserLocation() {
  // Initial location state before GPS is granted:
  // Zero hard-coded cities or coordinates.
  const [location, setLocation] = useState<UserLocation>({
    lat: null,
    lng: null,
    accuracy: null,
    area: undefined,
    city: undefined,
    state: undefined,
    address: "Location not detected yet. Click 'Detect live GPS location' to attach your real coordinates.",
    loading: false,
    isLiveGps: false,
  });

  const [permissionPromptNotice, setPermissionPromptNotice] = useState<string | null>(null);
  const isRequestingRef = useRef(false);

  const reverseGeocode = async (lat: number, lng: number, accuracy: number) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        {
          headers: {
            'Accept-Language': 'en',
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const addressObj = data.address || {};
        const area =
          addressObj.suburb ||
          addressObj.neighbourhood ||
          addressObj.residential ||
          addressObj.road ||
          addressObj.village ||
          addressObj.hamlet ||
          addressObj.subdistrict ||
          addressObj.county ||
          '';
        const city =
          addressObj.city ||
          addressObj.town ||
          addressObj.municipality ||
          addressObj.city_district ||
          addressObj.district ||
          addressObj.state_district ||
          '';
        const state = addressObj.state || addressObj.region || 'India';

        const parts = [area, city, state].filter(Boolean);
        const locationName = parts.length > 0 ? parts.join(', ') : 'Live Location';
        const displayAddress = `${locationName} (Live GPS: ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E)`;

        setLocation({
          lat,
          lng,
          accuracy,
          area: area || city || 'Current Area',
          city: city || area || 'Current City',
          state,
          address: displayAddress,
          loading: false,
          isLiveGps: true,
          error: undefined,
        });
        setPermissionPromptNotice(null);
        return;
      }
    } catch (e) {
      console.warn('Reverse geocoding error or timeout:', e);
    }

    // If reverse geocode times out or fails, preserve exact live coordinates without fake cities
    setLocation({
      lat,
      lng,
      accuracy,
      loading: false,
      isLiveGps: true,
      error: undefined,
      area: 'Live GPS Coordinates',
      city: 'Live Position',
      state: 'India',
      address: `Live GPS: ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E (±${Math.round(accuracy)}m)`,
    });
    setPermissionPromptNotice(null);
  };

  const requestLocation = useCallback(() => {
    if (isRequestingRef.current) return;
    isRequestingRef.current = true;

    if (!('geolocation' in navigator)) {
      setLocation({
        lat: null,
        lng: null,
        accuracy: null,
        loading: false,
        isLiveGps: false,
        address: 'GPS permission needed. Please enable the browser location',
        error: 'GPS permission needed. Please enable the browser location',
      });
      isRequestingRef.current = false;
      return;
    }

    setLocation((prev) => ({
      ...prev,
      loading: true,
      address: 'Detecting live GPS location...',
      error: undefined,
    }));
    setPermissionPromptNotice('Please allow location access when prompted by your browser.');

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          isRequestingRef.current = false;
          const { latitude, longitude, accuracy } = pos.coords;
          reverseGeocode(latitude, longitude, accuracy);
        },
        (err) => {
          isRequestingRef.current = false;
          console.warn('Geolocation error:', err);
          setPermissionPromptNotice(null);
          if (err.code === 1) {
            // Permission denied: strictly show requested error message without any fake city
            setLocation({
              lat: null,
              lng: null,
              accuracy: null,
              area: undefined,
              city: undefined,
              state: undefined,
              loading: false,
              isLiveGps: false,
              address: 'GPS permission needed. Please enable the browser location',
              error: 'GPS permission needed. Please enable the browser location',
            });
          } else {
            // Position unavailable or timeout
            setLocation({
              lat: null,
              lng: null,
              accuracy: null,
              area: undefined,
              city: undefined,
              state: undefined,
              loading: false,
              isLiveGps: false,
              address: 'GPS signal unavailable. Click "Detect live GPS location" to retry',
              error: 'GPS position unavailable or timed out. Click "Detect live GPS location" to retry.',
            });
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    } catch (e) {
      isRequestingRef.current = false;
      console.warn('Geolocation call safely caught in iframe/browser:', e);
      setPermissionPromptNotice(null);
      setLocation({
        lat: null,
        lng: null,
        accuracy: null,
        area: undefined,
        city: undefined,
        state: undefined,
        loading: false,
        isLiveGps: false,
        address: 'GPS permission needed. Please enable the browser location',
        error: 'GPS permission needed. Please enable the browser location',
      });
    }
  }, []);

  // Listen to browser permission state if available: auto-fetch if permission is granted
  useEffect(() => {
    if ('permissions' in navigator && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((permissionStatus) => {
          if (permissionStatus.state === 'granted') {
            requestLocation();
          }
          permissionStatus.onchange = () => {
            if (permissionStatus.state === 'granted') {
              requestLocation();
            } else if (permissionStatus.state === 'denied') {
              setLocation({
                lat: null,
                lng: null,
                accuracy: null,
                area: undefined,
                city: undefined,
                state: undefined,
                loading: false,
                isLiveGps: false,
                address: 'GPS permission needed. Please enable the browser location',
                error: 'GPS permission needed. Please enable the browser location',
              });
            }
          };
        })
        .catch(() => {
          // Permissions API query not supported in this context
        });
    }
  }, [requestLocation]);

  const getNearestPoliceMapsUrl = useCallback(() => {
    if (location.lat !== null && location.lng !== null) {
      return `https://www.google.com/maps/search/cyber+crime+police+station/@${location.lat},${location.lng},15z`;
    }
    return `https://www.google.com/maps/search/cyber+crime+police+station`;
  }, [location.lat, location.lng]);

  return {
    location,
    permissionPromptNotice,
    requestLocation,
    getNearestPoliceMapsUrl,
  };
}
