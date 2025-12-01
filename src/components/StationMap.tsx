import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, Clock, Users, Wifi, Coffee, Car, ShoppingBag, MapIcon, RefreshCw } from "lucide-react";
import { useGoogleMaps } from "@/hooks/useGoogleMaps";
import { useLocation } from "@/hooks/useLocation";
import { fetchNearbyStations } from '@/lib/locations';

interface Facility {
  id: string;
  name: string;
  type: 'toilet' | 'food' | 'atm' | 'platform' | 'exit' | 'shop' | 'waiting' | 'parking';
  position: { x: number; y: number };
  crowdLevel: 'low' | 'medium' | 'high';
  distance: string;
  walkTime: string;
}

const facilities: Facility[] = [
  { id: '1', name: 'Platform 1', type: 'platform', position: { x: 20, y: 80 }, crowdLevel: 'medium', distance: '120m', walkTime: '2 min' },
  { id: '2', name: 'Platform 2', type: 'platform', position: { x: 40, y: 80 }, crowdLevel: 'high', distance: '150m', walkTime: '3 min' },
  { id: '3', name: 'Food Court', type: 'food', position: { x: 60, y: 30 }, crowdLevel: 'medium', distance: '80m', walkTime: '1 min' },
  { id: '4', name: 'Restrooms', type: 'toilet', position: { x: 30, y: 40 }, crowdLevel: 'low', distance: '45m', walkTime: '1 min' },
  { id: '5', name: 'ATM', type: 'atm', position: { x: 75, y: 50 }, crowdLevel: 'low', distance: '95m', walkTime: '2 min' },
  { id: '6', name: 'Main Exit', type: 'exit', position: { x: 50, y: 10 }, crowdLevel: 'high', distance: '60m', walkTime: '1 min' },
  { id: '7', name: 'Waiting Area', type: 'waiting', position: { x: 40, y: 50 }, crowdLevel: 'low', distance: '35m', walkTime: '1 min' },
  { id: '8', name: 'Parking', type: 'parking', position: { x: 80, y: 20 }, crowdLevel: 'medium', distance: '200m', walkTime: '4 min' },
];

const getFacilityIcon = (type: string) => {
  switch (type) {
    case 'platform': return <Navigation className="h-4 w-4" />;
    case 'food': return <Coffee className="h-4 w-4" />;
    case 'toilet': return <MapPin className="h-4 w-4" />;
    case 'atm': return <MapPin className="h-4 w-4" />;
    case 'exit': return <MapPin className="h-4 w-4" />;
    case 'shop': return <ShoppingBag className="h-4 w-4" />;
    case 'waiting': return <Users className="h-4 w-4" />;
    case 'parking': return <Car className="h-4 w-4" />;
    default: return <MapPin className="h-4 w-4" />;
  }
};

const getCrowdColor = (level: string) => {
  switch (level) {
    case 'low': return 'crowd-low';
    case 'medium': return 'crowd-medium';
    case 'high': return 'crowd-high';
    default: return 'crowd-low';
  }
};

export const StationMap = ({ facility = null, directions = null }: { facility?: Facility | null, directions?: Facility | null }) => {
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [userPosition] = useState({ x: 50, y: 60 }); // Mock user position for fallback
  const [showGoogleMap, setShowGoogleMap] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<any>(null);
  const [nearbyStations, setNearbyStations] = useState<any[]>([]);
  
  const { isLoaded, error: mapsError, createMap } = useGoogleMaps();
  const { latitude, longitude, error: locationError, isLoading, hasLocation, refreshLocation } = useLocation();

  useEffect(() => {
    const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

    // If there's a Google API key and user requested Google map, initialize it.
    if (GOOGLE_API_KEY && isLoaded && showGoogleMap && mapRef.current && !googleMapRef.current) {
      try {
        const mapOptions = hasLocation ? {
          center: { lat: latitude!, lng: longitude! },
          zoom: 18
        } : undefined;
        
        googleMapRef.current = createMap(mapRef.current, mapOptions);
        
        // Add user marker if location is available
        if (hasLocation && googleMapRef.current && (window as any).google) {
          new (window as any).google.maps.Marker({
            position: { lat: latitude!, lng: longitude! },
            map: googleMapRef.current,
            title: 'Your Location',
            icon: {
              path: (window as any).google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#3b82f6',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2
            }
          });
        }
      } catch (error) {
        console.error('Error creating Google Map:', error);
      }
    }
  }, [isLoaded, showGoogleMap, hasLocation, latitude, longitude, createMap]);

  // If we don't have a Google key, use location services + backend to find nearby stations
  useEffect(() => {
    const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (GOOGLE_API_KEY) return; // Google key present: we rely on map flow

    // If we have a geolocation, call our nearby stations function
    if (hasLocation && latitude != null && longitude != null) {
      (async () => {
        try {
          const stations = await fetchNearbyStations(latitude, longitude, 2000);
          setNearbyStations(stations || []);

          // Auto-select the nearest returned station if none selected
          if ((!selectedFacility || selectedFacility == null) && stations && stations.length > 0) {
            // stations are expected sorted by distance
            const nearest = stations[0];
            // Map RPC result into Facility-like object when possible (best-effort)
            setSelectedFacility((prev) => prev ?? ({
              id: String(nearest.id),
              name: nearest.name ?? 'Nearby Station',
              type: 'platform',
              position: { x: 50, y: 50 }, // unknown in layout
              crowdLevel: 'medium',
              distance: nearest.distance ? `${Math.round(nearest.distance)}m` : '—',
              walkTime: '—'
            }));
          }
        } catch (err) {
          console.error('Failed to fetch nearby stations:', err);
        }
      })();
    }
  }, [hasLocation, latitude, longitude, selectedFacility]);

  // Highlight facility from props
  useEffect(() => {
    if (facility) {
      setSelectedFacility(facility);
    }
  }, [facility]);

  const toggleMapView = () => {
    setShowGoogleMap(!showGoogleMap);
  };

  // speak when a facility is selected (contextual message)
  useEffect(() => {
    if (!selectedFacility) return;
    // dynamic import to avoid SSR/module resolution issues in the editor
    import('@/lib/voice').then(({ getVoiceSettings, speak }) => {
      const s = getVoiceSettings();
      if (!s.enabled) return;
      const message = `${selectedFacility.name}. Distance ${selectedFacility.distance}. Walk time ${selectedFacility.walkTime}.`;
      speak(message, { lang: s.language });
    }).catch(() => {
      // ignore import errors in environments without modules
    });
  }, [selectedFacility]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Station Map</h2>
          <p className="text-muted-foreground">
            {isLoading ? 'Getting your location...' : 
             hasLocation ? `Location: ${latitude?.toFixed(4)}, ${longitude?.toFixed(4)}` : 
             'Location access needed'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleMapView}
            className="flex items-center gap-2"
          >
            <MapIcon className="h-4 w-4" />
            {showGoogleMap ? 'Station View' : 'Google Maps'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshLocation}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Getting...' : 'Refresh'}
          </Button>
          <Badge variant="outline" className={`
            ${hasLocation ? 'bg-green-500/10 text-green-600 border-green-500/30' : 
              locationError ? 'bg-red-500/10 text-red-600 border-red-500/30' :
              'bg-yellow-500/10 text-yellow-600 border-yellow-500/30'}
          `}>
            <Wifi className="h-3 w-3 mr-1" />
            {hasLocation ? 'Located' : locationError ? 'No GPS' : 'Connecting'}
          </Badge>
        </div>
      </div>

      {/* Location/Maps Errors */}
      {(locationError || mapsError) && (
        <Card className="p-4 border-yellow-200 bg-yellow-50">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <h3 className="font-medium text-yellow-800">Location Services</h3>
              <p className="text-sm text-yellow-700 mt-1">
                {locationError || mapsError}
                {!mapsError && ' Using station layout view instead.'}
              </p>
              {locationError && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refreshLocation}
                  className="mt-2"
                >
                  Try Again
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      <Card className="relative h-64 md:h-80 bg-gradient-to-br from-station-secondary to-background border-2 border-border overflow-hidden">
        {showGoogleMap && isLoaded ? (
          <div ref={mapRef} className="w-full h-full" />
        ) : (
          <>
            {/* Station layout background */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_hsl(var(--muted))_1px,_transparent_1px)] [background-size:20px_20px] opacity-30" />
        
        {/* User position */}
        <div 
          className="absolute w-4 h-4 bg-accent border-2 border-accent-foreground rounded-full shadow-facility transform -translate-x-2 -translate-y-2 z-20 animate-pulse"
          style={{ 
            left: `${userPosition.x}%`, 
            top: `${userPosition.y}%` 
          }}
        >
          <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-medium text-accent whitespace-nowrap">
            You
          </div>
        </div>

        {/* Facilities */}
        {facilities.map((facility) => (
          <div
            key={facility.id}
            className={`absolute w-6 h-6 rounded-full border-2 cursor-pointer transform -translate-x-3 -translate-y-3 z-10 transition-all duration-200 hover:scale-125 shadow-facility ${
              selectedFacility?.id === facility.id 
                ? 'bg-primary border-primary-foreground scale-125' 
                : `bg-${getCrowdColor(facility.crowdLevel)} border-background hover:border-accent`
            }`}
            style={{ 
              left: `${facility.position.x}%`, 
              top: `${facility.position.y}%` 
            }}
            onClick={() => setSelectedFacility(facility)}
          >
            <div className="flex items-center justify-center h-full text-white">
              {getFacilityIcon(facility.type)}
            </div>
          </div>
        ))}

        {/* Selected facility info */}
        {selectedFacility && (
          <Card className="absolute bottom-4 left-4 right-4 p-4 bg-card/95 backdrop-blur-sm border shadow-ar z-30">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-3 h-3 rounded-full bg-${getCrowdColor(selectedFacility.crowdLevel)}`} />
                  <h3 className="font-semibold">{selectedFacility.name}</h3>
                  <Badge variant="secondary" className="text-xs">
                    {selectedFacility.crowdLevel} crowd
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {selectedFacility.distance}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {selectedFacility.walkTime}
                  </div>
                </div>
                {directions && directions.id === selectedFacility.id && (
                  <div className="mt-2 text-accent font-semibold">Directions from your location to {selectedFacility.name} shown on map.</div>
                )}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline">
                  Directions
                </Button>
                <Button size="sm" className="bg-accent hover:bg-accent/90">
                  Navigate
                </Button>
              </div>
            </div>
          </Card>
        )}
          </>
        )}
      </Card>

      {/* Facility legend */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <div className="flex items-center gap-2 text-sm">
          <div className="w-3 h-3 rounded-full bg-crowd-low" />
          <span>Low crowd</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-3 h-3 rounded-full bg-crowd-medium" />
          <span>Medium crowd</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-3 h-3 rounded-full bg-crowd-high" />
          <span>High crowd</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-3 h-3 rounded-full bg-accent animate-pulse" />
          <span>Your location</span>
        </div>
      </div>

      {/* Nearby stations list (when Google Maps not available or as a companion) */}
      {nearbyStations && nearbyStations.length > 0 && (
        <Card className="mt-4 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Nearby Stations</h3>
            <Button size="sm" variant="ghost" onClick={() => {
              // request a refresh of location & nearby stations
              try { refreshLocation(); } catch { }
            }}>Refresh</Button>
          </div>

          <div className="space-y-2">
            {nearbyStations.map((st: any) => (
              <div key={st.id} className="flex items-center justify-between p-2 rounded-md hover:bg-accent/5 cursor-pointer" onClick={() => {
                // Map station into Facility-like selection
                setSelectedFacility({
                  id: String(st.id),
                  name: st.name ?? 'Nearby Station',
                  type: 'platform',
                  position: { x: 50, y: 50 },
                  crowdLevel: 'medium',
                  distance: st.distance ? `${Math.round(st.distance)}m` : '—',
                  walkTime: '—'
                });
              }}>
                <div>
                  <div className="font-medium">{st.name ?? 'Station'}</div>
                  <div className="text-xs text-muted-foreground">{st.distance ? `${Math.round(st.distance)} m` : ''}</div>
                </div>
                <div className="text-sm text-muted-foreground">Select</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};