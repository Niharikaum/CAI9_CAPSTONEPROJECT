import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseKey)

// Types for our location functions
export type Location = Database['public']['Tables']['locations']['Row']
export type NewLocation = Database['public']['Tables']['locations']['Insert']
export type LocationUpdate = Database['public']['Tables']['locations']['Update']
export type NearbyLocation = Location & { distance: number }

export class LocationError extends Error {
  constructor(message: string, public details?: any) {
    super(message)
    this.name = 'LocationError'
  }
}

// Helper function to format error messages
function handleError(error: any): never {
  console.error('Location operation failed:', error)
  throw new LocationError(
    error?.message || 'Operation failed',
    error?.details || error
  )
}

/**
 * Get all locations, optionally filtered by type
 */
export async function getLocations(type?: string): Promise<Location[]> {
  try {
    let query = supabase
      .from('locations')
      .select('*')
      .order('created_at', { ascending: false })

    if (type) {
      query = query.eq('type', type)
    }

    const { data, error } = await query
    
    if (error) handleError(error)
    return data || []
  } catch (error) {
    handleError(error)
  }
}

/**
 * Get a single location by ID
 */
export async function getLocationById(id: number): Promise<Location | null> {
  try {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') return null // Row not found
      handleError(error)
    }
    return data
  } catch (error) {
    handleError(error)
  }
}

/**
 * Create a new location
 */
export async function createLocation(location: NewLocation): Promise<Location> {
  try {
    const { data, error } = await supabase
      .from('locations')
      .insert(location)
      .select()
      .single()

    if (error) handleError(error)
    if (!data) handleError(new Error('Failed to create location'))
    return data
  } catch (error) {
    handleError(error)
  }
}

/**
 * Update an existing location
 */
export async function updateLocation(id: number, updates: LocationUpdate): Promise<Location> {
  try {
    const { data, error } = await supabase
      .from('locations')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) handleError(error)
    if (!data) handleError(new Error('Location not found'))
    return data
  } catch (error) {
    handleError(error)
  }
}

/**
 * Delete a location
 */
export async function deleteLocation(id: number): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('locations')
      .delete()
      .eq('id', id)

    if (error) handleError(error)
    return true
  } catch (error) {
    handleError(error)
  }
}

/**
 * Get locations within a radius of a point
 */
export async function getNearbyLocations(
  lat: number, 
  lng: number, 
  radiusMeters: number = 1000
): Promise<NearbyLocation[]> {
  try {
    // Call the DB RPC that returns id,name,lat,lng,distance. The Database
    // types define the return shape (see src/types/supabase.generated.ts).
    const res = await supabase.rpc('nearby_locations', {
      latitude: lat,
      longitude: lng,
      radius_meters: radiusMeters,
    })

    // `res.data` should be an array of objects with id,name,lat,lng,distance.
    // Cast to NearbyLocation[] (typed by Database.Functions) to keep callers typed.
    const data = res.data as NearbyLocation[] | null
    const error = res.error

    if (error) handleError(error)
    return data ?? []
  } catch (error) {
    handleError(error)
  }
}

/**
 * Subscribe to real-time location updates
 * Returns an unsubscribe function
 */
export function subscribeToLocations(
  callback: (payload: { new: Location, eventType: 'INSERT' | 'UPDATE' | 'DELETE' }) => void
): () => void {
  const subscription = supabase
    .channel('locations')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'locations'
      },
      (payload) => {
        callback({
          new: payload.new as Location,
          eventType: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE'
        })
      }
    )
    .subscribe()

  return () => {
    subscription.unsubscribe()
  }
}