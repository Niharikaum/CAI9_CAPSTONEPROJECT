// Add getCrowdColor utility for badge color
const getCrowdColor = (level: string) => {
  switch (level) {
    case 'low': return 'success';
    case 'medium': return 'warning';
    case 'high': return 'destructive';
    default: return 'success';
  }
};
import { useState } from "react";
import { useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Clock, Users, Navigation, Coffee, Car, ShoppingBag, Wifi, Info } from "lucide-react";

interface Facility {
  id: string;
  name: string;
  type: 'toilet' | 'food' | 'atm' | 'platform' | 'exit' | 'shop' | 'waiting' | 'parking' | 'wifi' | 'info';
  description: string;
  distance: string;
  walkTime: string;
  crowdLevel: 'low' | 'medium' | 'high';
  isAccessible: boolean;
  isOpen: boolean;
  openHours?: string;
}

const facilities: Facility[] = [
  {
    id: '1',
    name: 'Platform 1',
    type: 'platform',
    description: 'Express trains to downtown',
    distance: '120m',
    walkTime: '2 min',
    crowdLevel: 'medium',
    isAccessible: true,
    isOpen: true,
  },
  {
    id: '2',
    name: 'Food Court',
    type: 'food',
    description: 'Various restaurants and cafes',
    distance: '80m',
    walkTime: '1 min',
    crowdLevel: 'high',
    isAccessible: true,
    isOpen: true,
    openHours: '6:00 AM - 11:00 PM',
  },
  {
    id: '3',
    name: 'Restrooms',
    type: 'toilet',
    description: 'Clean facilities with baby changing',
    distance: '45m',
    walkTime: '1 min',
    crowdLevel: 'low',
    isAccessible: true,
    isOpen: true,
  },
  {
    id: '4',
    name: 'ATM',
    type: 'atm',
    description: 'Multiple banks available',
    distance: '95m',
    walkTime: '2 min',
    crowdLevel: 'low',
    isAccessible: true,
    isOpen: true,
  },
  {
    id: '5',
    name: 'Gift Shop',
    type: 'shop',
    description: 'Souvenirs and travel essentials',
    distance: '110m',
    walkTime: '2 min',
    crowdLevel: 'medium',
    isAccessible: true,
    isOpen: true,
    openHours: '7:00 AM - 10:00 PM',
  },
  {
    id: '6',
    name: 'Parking Garage',
    type: 'parking',
    description: '500 spaces, Level 1-3',
    distance: '200m',
    walkTime: '4 min',
    crowdLevel: 'medium',
    isAccessible: true,
    isOpen: true,
  },
];

const getFacilityIcon = (type: string) => {
  switch (type) {
    case 'platform': return <Navigation className="h-5 w-5" />;
    case 'food': return <Coffee className="h-5 w-5" />;
    case 'toilet': return <MapPin className="h-5 w-5" />;
    case 'atm': return <MapPin className="h-5 w-5" />;
    case 'exit': return <MapPin className="h-5 w-5" />;
    case 'shop': return <ShoppingBag className="h-5 w-5" />;
    case 'waiting': return <Users className="h-5 w-5" />;
    case 'parking': return <Car className="h-5 w-5" />;
    case 'wifi': return <Wifi className="h-5 w-5" />;
    case 'info': return <Info className="h-5 w-5" />;
    default: return <MapPin className="h-5 w-5" />;
  }
};

export const FacilitySearch = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const handleViewOnMap = useCallback((facility: Facility) => {
    window.dispatchEvent(new CustomEvent("facility:viewOnMap", { detail: facility }));
  }, []);
  const handleGetDirections = useCallback((facility: Facility) => {
    window.dispatchEvent(new CustomEvent("facility:getDirections", { detail: facility }));
  }, []);
  const filteredFacilities = searchQuery.trim() === ''
    ? facilities
    : facilities.filter(facility =>
        facility.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        facility.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        facility.type.toLowerCase().includes(searchQuery.toLowerCase())
      );
  return (
    <div className="space-y-4">
      <div className="p-2 bg-yellow-100 text-yellow-800 rounded mb-2 text-sm">DEBUG: facilities array length: {facilities.length}</div>
      <div>
        <h2 className="text-2xl font-bold mb-2">Find Facilities</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search for facilities, platforms, services..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      <div className="space-y-3">
        {filteredFacilities.length === 0 ? (
          <Card className="p-8 text-center">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No facilities found</h3>
            <p className="text-muted-foreground">Try searching for platforms, food, restrooms, or other services</p>
          </Card>
        ) : (
          filteredFacilities.map((facility) => (
            <Card 
              key={facility.id}
              className={`p-4 cursor-pointer transition-all duration-200 hover:shadow-facility border-2 ${
                selectedFacility?.id === facility.id 
                  ? 'border-primary bg-primary/5' 
                  : 'border-border hover:border-accent/50'
              }`}
              onClick={() => setSelectedFacility(selectedFacility?.id === facility.id ? null : facility)}
            >
              {/* ...existing code... */}
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  facility.type === 'platform' ? 'bg-primary/10 text-primary' :
                  facility.type === 'food' ? 'bg-accent/10 text-accent' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {getFacilityIcon(facility.type)}
                </div>
                <div className="flex-1">
                  {/* ...existing code... */}
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-lg">{facility.name}</h3>
                      <p className="text-muted-foreground text-sm">{facility.description}</p>
                    </div>
                    <div className="flex gap-2">
                      {facility.isAccessible && (
                        <Badge variant="outline" className="text-xs">
                          Accessible
                        </Badge>
                      )}
                      <Badge 
                        variant={getCrowdColor(facility.crowdLevel) as "default" | "secondary" | "destructive" | "outline"}
                        className="text-xs"
                      >
                        {facility.crowdLevel} crowd
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {facility.distance}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {facility.walkTime}
                    </div>
                    {facility.openHours && (
                      <div className="flex items-center gap-1">
                        <span>Open: {facility.openHours}</span>
                      </div>
                    )}
                  </div>
                  {selectedFacility?.id === facility.id && (
                    <div className="flex gap-2 pt-2 border-t">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleViewOnMap(facility)}
                      >
                        <MapPin className="h-3 w-3 mr-1" />
                        View on Map
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 bg-accent hover:bg-accent/90"
                        onClick={() => handleGetDirections(facility)}
                      >
                        <Navigation className="h-3 w-3 mr-1" />
                        Get Directions
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};