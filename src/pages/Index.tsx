import { useState, useEffect } from "react";
import { Navigation } from "@/components/Navigation";
import { StationMap } from "@/components/StationMap";
import { ARNavigation } from "@/components/ARNavigation";
import { FacilitySearch } from "@/components/FacilitySearch";
import { AlertsPanel } from "@/components/AlertsPanel";
import { useLocation } from '@/hooks/useLocation';
import { fetchNearbyStations } from '@/lib/locations';

// Dynamic hero will feature the nearest station based on user's location

const Index = () => {
  const [activeView, setActiveView] = useState<'map' | 'ar' | 'search' | 'alerts'>('map');
  const [mapFacility, setMapFacility] = useState(null);
  const [mapDirections, setMapDirections] = useState(null);

  // Listen for FacilitySearch events
  useEffect(() => {
    const handleViewOnMap = (e) => {
      setMapFacility(e.detail);
      setMapDirections(null);
      setActiveView('map');
    };
    const handleGetDirections = (e) => {
      setMapFacility(e.detail);
      setMapDirections(e.detail);
      setActiveView('map');
    };
    window.addEventListener('facility:viewOnMap', handleViewOnMap);
    window.addEventListener('facility:getDirections', handleGetDirections);
    return () => {
      window.removeEventListener('facility:viewOnMap', handleViewOnMap);
      window.removeEventListener('facility:getDirections', handleGetDirections);
    };
  }, []);

  const renderActiveView = () => {
    switch (activeView) {
      case 'map':
        return <StationMap facility={mapFacility} directions={mapDirections} />;
      case 'ar':
        return <ARNavigation />;
      case 'search':
        return <FacilitySearch />;
      case 'alerts':
        return <AlertsPanel />;
      default:
        return <StationMap facility={mapFacility} directions={mapDirections} />;
    }
  };

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-blue-900 via-purple-800 to-pink-700">
      {/* Animated background shapes */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-80 h-80 bg-blue-400 opacity-20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-pink-400 opacity-20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/2 left-1/2 w-56 h-56 bg-purple-400 opacity-10 rounded-full blur-2xl animate-pulse" />
      </div>

      {/* Dynamic Hero Section */}
      <div className="relative z-10 flex justify-center pt-10 pb-4">
        <DynamicHero />
      </div>

      {/* Navigation bar with hamburger menu */}
      <div className="container mx-auto max-w-6xl px-4 pt-12 relative z-20">
        <Navigation activeView={activeView} onViewChange={setActiveView} />
      </div>


      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-6xl relative z-10">
        <div className="space-y-8">
          <main className="min-h-[600px] rounded-2xl bg-white/10 backdrop-blur-lg shadow-2xl p-8">
            {renderActiveView()}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Index;

function DynamicHero() {
  const { latitude, longitude, hasLocation, isLoading } = useLocation();
  const [featured, setFeatured] = useState<any | null>(null);

  useEffect(() => {
    if (!hasLocation || latitude == null || longitude == null) return;
    let mounted = true;
    (async () => {
      try {
        const stations = await fetchNearbyStations(latitude, longitude, 3000);
        if (!mounted) return;
        if (stations && stations.length > 0) {
          setFeatured(stations[0]);
        }
      } catch (err) {
        console.error('Failed to load featured station', err);
      }
    })();

    return () => { mounted = false; };
  }, [hasLocation, latitude, longitude]);

  return (
    <div className="relative w-full max-w-2xl h-64 md:h-80 bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 flex flex-col justify-end overflow-hidden">
      {/* Railway station image background */}
      <img src="/images/railway-hero.jpg" alt="Railway Station" className="absolute inset-0 w-full h-full object-cover rounded-3xl opacity-60" />
      {/* Decorative gradient bar */}
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 animate-gradient-x" />
      <div className="absolute inset-0 opacity-80 bg-[linear-gradient(120deg,#0000,#0006)] rounded-3xl" />
      <div className="relative z-10 p-8 text-white w-full">
        <div className="flex items-center gap-3 mb-2">
          <svg width="36" height="36" fill="none" viewBox="0 0 36 36" className="drop-shadow-lg"><circle cx="18" cy="18" r="18" fill="url(#grad)" /><defs><radialGradient id="grad" cx="0.5" cy="0.5" r="0.5" fx="0.5" fy="0.5"><stop offset="0%" stopColor="#ffe066" /><stop offset="50%" stopColor="#f783ac" /><stop offset="100%" stopColor="#5f5fff" /></radialGradient></defs></svg>
          <h1 className="text-4xl md:text-5xl font-extrabold drop-shadow-lg bg-gradient-to-r from-yellow-300 via-pink-400 to-blue-400 bg-clip-text text-transparent">Railway Navigator</h1>
        </div>
        <p className="text-lg opacity-95 mb-4 font-medium bg-gradient-to-r from-white/80 via-pink-200 to-blue-200 bg-clip-text text-transparent">Smart navigation for modern stations</p>
        {isLoading && <p className="text-sm animate-pulse">Detecting your location…</p>}
        {!isLoading && !hasLocation && (
          <p className="text-sm">Enable location to see nearby stations and personalized info.</p>
        )}
        {featured && (
          <div className="mt-3 bg-white/20 p-4 rounded-xl inline-block shadow-lg border border-white/30">
            <div className="text-sm text-white/80">Featured Nearby</div>
            <div className="font-semibold text-xl text-yellow-200 drop-shadow">{featured.name}</div>
            <div className="text-sm text-white/70">Approx {Math.round(featured.distance || 0)} m away</div>
          </div>
        )}
      </div>
    </div>
  );
}
