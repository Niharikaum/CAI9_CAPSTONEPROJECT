import { useState, useEffect, useRef, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowUp, Camera, Navigation2, Target, Clock, MapPin, Zap } from "lucide-react";
import { 
  getNearbyLocations,
  subscribeToLocations,
  type NearbyLocation 
} from "@/lib/supabase";
import { openaiSearch } from '@/lib/openai';
import { speak, getVoiceSettings } from '@/lib/voice';

// Utilities for bearing calculations
function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

function computeBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const φ1 = toRadians(lat1);
  const φ2 = toRadians(lat2);
  const Δλ = toRadians(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (toDegrees(θ) + 360) % 360; // bearing in degrees
}

function normalizeAngle(angle: number): number {
  // normalize to [-180,180]
  let a = ((angle + 180) % 360) - 180;
  if (a < -180) a += 360;
  return a;
}

export const ARNavigation = () => {
  // AR state
  const [isARActive, setIsARActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const orientationHandlerRef = useRef<((ev: DeviceOrientationEvent) => void) | null>(null);
  
  // Location state
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);

  // Nearby locations state
  const [nearbyLocations, setNearbyLocations] = useState<NearbyLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<NearbyLocation | null>(null);
  const [locationUpdateTime, setLocationUpdateTime] = useState<Date>(new Date());

  // Geolocation watcher
  const watchIdRef = useRef<number | null>(null);

  // Start watching position with high accuracy
  const startLocationTracking = useCallback(() => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser.');
      return;
    }

    // Clear any existing watcher
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const newPosition = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        };
        setPosition(newPosition);
        setAccuracy(pos.coords.accuracy);
        setSpeed(pos.coords.speed);
        setLocationUpdateTime(new Date());

        // Fetch nearby locations when position updates
        try {
          const locations = await getNearbyLocations(
            newPosition.lat,
            newPosition.lng,
            1000 // 1km radius
          );
          setNearbyLocations(locations);

          // Auto-select the nearest location if none is selected
          if (!selectedLocation && locations.length > 0) {
            setSelectedLocation(locations[0]); // locations are sorted by distance
          }
        } catch (error) {
          console.error('Failed to fetch nearby locations:', error);
        }
      },
      (error) => {
        console.error('Error getting location:', error);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 5000
      }
    );
  }, [selectedLocation]);

  // Start location tracking when component mounts
  useEffect(() => {
    startLocationTracking();
    
    // Subscribe to real-time location updates
    const unsubscribe = subscribeToLocations(({ new: location, eventType }) => {
      if (!position) return;

      // Update nearby locations when a location changes
      getNearbyLocations(position.lat, position.lng, 1000)
        .then(locations => {
          setNearbyLocations(locations);
          
          // Update selected location if it was modified
          if (selectedLocation && location.id === selectedLocation.id) {
            const updatedLocation = locations.find(l => l.id === selectedLocation.id);
            if (updatedLocation) {
              setSelectedLocation(updatedLocation);
            }
          }
        })
        .catch(error => {
          console.error('Failed to update nearby locations:', error);
        });
    });

    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      unsubscribe();
    };
  }, [startLocationTracking, position, selectedLocation]);   // Read Google API key from Vite env
  // Google Maps API key is read by the `useGoogleMaps` hook when needed. We
  // avoid accessing it directly here so the component can run without a key.
  
  // Stop camera and sensors when AR is disabled
  useEffect(() => {
    if (!isARActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (orientationHandlerRef.current) {
        window.removeEventListener("deviceorientation", orientationHandlerRef.current as EventListener, true);
        orientationHandlerRef.current = null;
      }
    }
  }, [isARActive]);

  // Start camera and sensors when AR enabled
  const startAR = useCallback(async () => {
    try {
      // Camera (prefer environment-facing camera on mobile)
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Geolocation
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          (err) => console.warn("Geolocation error", err),
          { enableHighAccuracy: true }
        );

        navigator.geolocation.watchPosition(
          (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          (err) => console.warn("Geolocation watch error", err),
          { enableHighAccuracy: true }
        );
      }

      // Device orientation for heading (may require user permission on some platforms)
      orientationHandlerRef.current = (ev: DeviceOrientationEvent) => {
        // alpha gives rotation around z-axis (0–360) relative to device coordinate frame
        if (ev.absolute !== null && ev.alpha !== null) {
          // alpha is the compass heading when absolute is true on some devices
          setHeading(ev.alpha as number);
        }
      };

      if (orientationHandlerRef.current) {
        window.addEventListener("deviceorientation", orientationHandlerRef.current as EventListener, true);
      }
    } catch (err) {
      console.warn("Unable to start camera or sensors", err);
    }
  }, []);

  const stopAR = useCallback(() => {
    setIsARActive(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    // remove deviceorientation listener
    if (orientationHandlerRef.current) {
      window.removeEventListener("deviceorientation", orientationHandlerRef.current as EventListener, true);
      orientationHandlerRef.current = null;
    }
  }, []);

  // Calculate relative bearing between heading and destination
  const calculateRelativeBearing = useCallback(() => {
    if (!position || !selectedLocation || heading === null) return null;

    const absoluteBearing = computeBearing(
      position.lat,
      position.lng,
      selectedLocation.lat,
      selectedLocation.lng
    );

    // Calculate relative bearing (angle between device heading and destination)
    let relativeBearing = absoluteBearing - heading;
    return normalizeAngle(relativeBearing);
  }, [position, selectedLocation, heading]);

  // Get direction instruction based on relative bearing
  const getDirectionInstruction = useCallback((relativeBearing: number | null) => {
    if (relativeBearing === null) return "Determining direction...";
    
    if (Math.abs(relativeBearing) < 15) {
      return "Continue straight ahead";
    } else if (relativeBearing > 0) {
      return `Turn ${Math.abs(relativeBearing)}° right`;
    } else {
      return `Turn ${Math.abs(relativeBearing)}° left`;
    }
  }, []);

  // When a location is selected, ask OpenAI for short routing instructions (best-effort)
  useEffect(() => {
    let mounted = true;
    if (!selectedLocation || !position) return;
    (async () => {
      try {
        const query = `Provide short step-by-step walking directions from ${position.lat},${position.lng} to ${selectedLocation.lat},${selectedLocation.lng} in 3-4 concise steps.`;
        const resp = await openaiSearch({ query, lat: position.lat, lng: position.lng, limit: 1 });
        const result = resp?.result ?? resp;
        // Expecting either parsed JSON or raw_text
        let instructions = null;
        if (Array.isArray(result) && result[0]?.routing_instructions) {
          instructions = result[0].routing_instructions;
        } else if (result?.raw_text) {
          instructions = result.raw_text;
        }
        if (mounted && instructions) {
          const text = typeof instructions === 'string' ? instructions : JSON.stringify(instructions);
          // update selectedLocation with routing_instructions (unsafe cast)
          setSelectedLocation((prev) => prev ? ({ ...(prev as any), routing_instructions: text } as any) : prev);
          const s = getVoiceSettings();
          if (s.enabled) speak(text, { lang: s.language });
        }
      } catch (err) {
        // ignore
      }
    })();

    return () => { mounted = false; };
  }, [selectedLocation, position]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">AR Navigation</h2>
          <p className="text-muted-foreground">Enhanced reality directions</p>
        </div>
        <Button
          variant={isARActive ? "default" : "outline"}
          onClick={async () => {
            if (!isARActive) {
              await startAR();
              setIsARActive(true);
            } else {
              stopAR();
            }
          }}
          className={isARActive ? "bg-accent hover:bg-accent/90" : ""}
        >
          <Camera className="h-4 w-4 mr-2" />
          {isARActive ? "AR Active" : "Start AR"}
        </Button>
      </div>

      {/* AR Camera View */}
      <Card className="relative aspect-[4/3] bg-black/5 border-2 border-primary/30 overflow-hidden">
        {isARActive ? (
          <>
            {/* real camera video */}
            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" playsInline muted />

            {/* overlay translucent gradients */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/10 opacity-40 pointer-events-none" />

            {/* Direction Arrow and Distance */}
            {selectedLocation && (
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="relative">
                  <div className="w-16 h-16 bg-accent/90 rounded-full flex items-center justify-center shadow-ar">
                    <ArrowUp
                      className="h-8 w-8 text-accent-foreground transition-transform duration-300"
                      style={{ transform: `rotate(${calculateRelativeBearing() ?? 0}deg)` }}
                    />
                  </div>
                  <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-accent/90 px-3 py-1 rounded-full">
                    <span className="text-sm font-medium text-accent-foreground">
                      {selectedLocation.distance.toFixed(0)}m
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Nearby Locations Indicators */}
            <div className="absolute top-6 right-6 space-y-2">
              {nearbyLocations.slice(0, 3).map((location) => (
                <div
                  key={location.id}
                  onClick={() => setSelectedLocation(location)}
                  className={`${
                    selectedLocation?.id === location.id
                      ? 'bg-success/90'
                      : 'bg-card/90'
                  } px-3 py-2 rounded-lg flex items-center gap-2 cursor-pointer hover:bg-success/75 transition-colors`}
                >
                  <Target className="h-4 w-4 text-success-foreground" />
                  <span className="text-sm font-medium text-success-foreground">
                    {location.name} ({location.distance.toFixed(0)}m)
                  </span>
                </div>
              ))}
            </div>

            {/* AR Navigation Overlay */}
            {selectedLocation && (
              <Card className="absolute bottom-4 left-4 right-4 p-4 bg-card/95 backdrop-blur-sm border shadow-ar">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-lg mb-1">
                      {getDirectionInstruction(calculateRelativeBearing())}
                    </p>
                    {/* Routing instructions from OpenAI when available */}
                    {/* routing_instructions is attached at runtime (may be absent in types) */}
                    {(selectedLocation as any)?.routing_instructions && (
                      <p className="text-sm text-muted-foreground mt-2">{(selectedLocation as any).routing_instructions}</p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {selectedLocation.distance.toFixed(0)}m remaining
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {Math.round(selectedLocation.distance / 1.4 / 60)}min walk
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {accuracy !== null && (
                      <Badge variant="outline" className="bg-card/20">
                        ±{accuracy.toFixed(0)}m
                      </Badge>
                    )}
                    <Badge variant="secondary" className="bg-accent/20 text-accent border-accent/30">
                      <Zap className="h-3 w-3 mr-1" />
                      Active
                    </Badge>
                  </div>
                </div>
              </Card>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <Camera className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">AR Navigation Ready</h3>
            <p className="text-muted-foreground mb-6">
              Point your camera to see real-time directions overlaid on your station view
            </p>
            <Button
              onClick={async () => {
                await startAR();
                setIsARActive(true);
              }}
              className="bg-accent hover:bg-accent/90"
            >
              <Camera className="h-4 w-4 mr-2" />
              Activate AR Mode
            </Button>
          </div>
        )}
      </Card>

      {/* Navigation Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Navigation2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-medium">Direction</p>
              <p className="text-sm text-muted-foreground">
                {selectedLocation ? (
                  getDirectionInstruction(calculateRelativeBearing())
                ) : (
                  "Select a destination"
                )}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
              <Clock className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="font-medium">Estimated Time</p>
              <p className="text-sm text-muted-foreground">
                {selectedLocation ? (
                  `${Math.round(selectedLocation.distance / 1.4 / 60)}min walk`
                ) : (
                  "Select a destination"
                )}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-success/10 rounded-lg flex items-center justify-center">
              <Target className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="font-medium">Nearby Locations</p>
              <p className="text-sm text-muted-foreground">
                {nearbyLocations.length
                  ? `${nearbyLocations.length} found`
                  : "Searching..."}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Nearby Locations List */}
      {nearbyLocations.length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold mb-4">Nearby Points of Interest</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {nearbyLocations.map((location) => (
              <Card
                key={location.id}
                className={`p-3 cursor-pointer hover:bg-accent/5 transition-colors ${
                  selectedLocation?.id === location.id ? 'border-accent' : ''
                }`}
                onClick={() => setSelectedLocation(location)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{location.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {location.type || "Point of Interest"}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {location.distance.toFixed(0)}m
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};