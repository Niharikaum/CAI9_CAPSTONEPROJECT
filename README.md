# 🚆 RailNav: Real-time Railway Navigation System

**RailNav** is a cutting-edge mobile application powered by **Supabase's real-time database** that revolutionizes navigation within railway stations. By leveraging Supabase's real-time capabilities, the app provides instant updates for **live location tracking**, **augmented reality (AR) navigation**, and **dynamic station information**, ensuring travelers can move through complex railway environments with confidence and ease.

---

# Technical Implementation with Supabase

## ⚡ Supabase Real-time Features

- **Live Location Updates**: Utilizing Supabase's `realtime` subscription for instant position tracking
- **Real-time Station Data**: Immediate updates for platform changes, crowd density, and service alerts
- **Synchronized AR Markers**: Real-time AR overlay updates using Supabase's broadcast channels
- **User Presence**: Track active users and their movements using Presence channels
- **Automated Notifications**: Instant alerts through database changes and Edge Functions

---

## 📱 Features

### 1. Real-Time Navigation
- **User Location Tracking:** Uses GPS to show a real-time location on the station map.
- **Facility Locator:** Find toilets, food stalls, waiting areas, platforms, and more. Get directions to the nearest one.

### 2. Augmented Reality (AR) Navigation
- **AR Overlay Navigation:** 3D arrows and symbols guide users via camera view to facilities and exits.
- **Dynamic AR Updating:** Automatically adjusts direction arrows as users move.
- **AR Facility Icons:** View vending machines, toilets, platforms, and other amenities directly through AR graphics.

### 3. Amenities and Station Facilities
- **Restrooms, Food Courts, ATMs, Wheelchair Accessibility:** Visual indicators and directions for easy access.
- **Platform Information in AR:** Real-time train schedules and platform numbers appear in AR when near platforms.

### 4. Interactive Station Map
- **Live User Position:** A pinned marker shows user’s current location.
- **Facility Highlights:** Toilets, food stalls, ATMs, platforms, etc.
- **Search & Tap Routing:** Search any destination and instantly get map/AR navigation.
- **Turn-by-Turn Routing:** Smart routing with visual and AR guidance.

### 5. Distance & Time Estimation
- **Walking Distance:** Distance in meters or kilometers from current location to destination.
- **Estimated Arrival Time:** Automatically calculates time based on walking speed and route.

### 6. Alarm & Notification System
- **Proximity Alerts:** Get notified when nearing facilities or platform exits.
- **Station Arrival Alarm:** Get alerts when your train is about to reach your station – perfect for sleepy or distracted travelers.

### 7. Crowd Density Monitoring
- **Real-Time Crowd Indicators:** Live crowd data helps avoid congestion.
- **Color-coded Bar Levels:** Low, Medium, High density visualization to help users make decisions quickly.

---

## 🚀 Technologies Used

- **GPS/Location Services**
- **Augmented Reality (ARKit / ARCore)**
- **Realtime Database (e.g., Firebase, AWS)**
- **Native Mobile Development (Swift for iOS / Kotlin for Android)**
- **3D Rendering for AR Guidance**
- **Crowd Density via IoT Sensors or Crowd-sourced Data**

---

## 📦 Installation

> Coming soon: Detailed platform-specific setup instructions (iOS/Android)

---

## 🛠 Technical Implementation Details

### Setup and Installation

1. Clone and install dependencies:
```bash
git clone https://github.com/kiranshettyyy/CAI9_CAPSTONE_PROJECT.git
cd CAI9_CAPSTONE_PROJECT
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env

# Add your Supabase credentials
VITE_SUPABASE_URL=your_url
VITE_SUPABASE_ANON_KEY=your_key
```

3. Start development server:
```bash
npm run dev
```

### Supabase Configuration

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Initialize and link project:
```bash
supabase init
supabase link --project-ref your-project-ref
```

3. Deploy database changes:
```bash
supabase db push
```

4. Set up Edge Functions:
```bash
# Deploy all functions
supabase functions deploy
```

### Core Technical Features

#### AR Navigation Component
```typescript
import { ARNavigation } from '@/components/ARNavigation';

// Implements:
// - Real-time location tracking
// - AR overlay with directions
// - Distance calculations
// - Station facility markers
<ARNavigation />
```

#### Real-time Location Updates
```typescript
// Subscribe to location changes
const subscription = supabase
  .channel('locations')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'locations' },
    (payload) => {
      // Update UI with new location data
    }
  )
  .subscribe();
```

#### Authentication Flow
```typescript
// Sign in with Supabase Auth
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
});

// Create user profile
const { data: profile } = await supabase
  .from('profiles')
  .insert([{ id: user.id, preferences: {} }]);
```

### Security Implementation

- Row Level Security (RLS) policies for data protection
- Secure authentication via Supabase Auth
- Protected API endpoints using Edge Functions
- Environment variable encryption
- Data validation and sanitization

### API Examples

#### Location Services
```typescript
// Find nearby stations
const { data: stations } = await supabase
  .rpc('find_nearby_stations', {
    lat: 12.9716,
    lng: 77.5946,
    radius: 1000
  });

// Update user location
const { error } = await supabase
  .from('profiles')
  .update({ 
    location: { lat, lng, updated_at: new Date() }
  })
  .eq('id', user.id);
```

#### Real-time Subscriptions
```typescript
// Subscribe to station updates
const subscription = supabase
  .channel('stations')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'locations' },
    handleStationUpdate
  )
  .subscribe();
```

### Testing Infrastructure

```bash
# Run unit tests
npm test

# Run with coverage
npm run test:coverage

# E2E tests
npm run test:e2e
```

### Browser & Device Requirements

- Modern browsers (Chrome, Safari, Firefox, Edge - latest versions)
- WebGL support
- Camera access
- Geolocation API
- Device orientation API

### Contributing Guidelines

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### License

MIT

---

Built with ❤️ using Supabase
