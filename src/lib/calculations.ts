import { supabase } from '@/lib/supabase';

export interface UserCalculation {
  id: number;
  user_id: string;
  metric_name: string;
  metric_value: number;
  metadata: Record<string, any> | null;
  calculated_at: string;
  updated_at: string;
}

/**
 * Track a user calculation/metric
 */
export async function trackCalculation(
  userId: string,
  metricName: string,
  metricValue: number,
  metadata?: Record<string, any>
): Promise<UserCalculation | null> {
  try {
    const { data, error } = await (supabase
      .from('user_calculations')
      .insert([
        {
          user_id: userId,
          metric_name: metricName,
          metric_value: metricValue,
          metadata: metadata || null,
        } as any,
      ])
      .select()
      .single() as any);

    if (error) {
      console.error('Failed to track calculation:', error);
      return null;
    }
    return data as UserCalculation;
  } catch (err) {
    console.error('Error tracking calculation:', err);
    return null;
  }
}

/**
 * Get user calculations for a specific metric
 */
export async function getUserCalculations(
  userId: string,
  metricName: string,
  limit = 100
): Promise<UserCalculation[]> {
  try {
    const { data, error } = await (supabase
      .from('user_calculations')
      .select('*')
      .eq('user_id', userId)
      .eq('metric_name', metricName)
      .order('calculated_at', { ascending: false })
      .limit(limit) as any);

    if (error) {
      console.error('Failed to fetch calculations:', error);
      return [];
    }
    return (data || []) as UserCalculation[];
  } catch (err) {
    console.error('Error fetching calculations:', err);
    return [];
  }
}

/**
 * Get all user calculations grouped by metric
 */
export async function getUserAllCalculations(
  userId: string,
  limit = 100
): Promise<Record<string, UserCalculation[]>> {
  try {
    const { data, error } = await supabase
      .from('user_calculations')
      .select('*')
      .eq('user_id', userId)
      .order('calculated_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Failed to fetch all calculations:', error);
      return {};
    }

    // Group by metric_name
    const grouped: Record<string, UserCalculation[]> = {};
    (data || []).forEach((calc) => {
      if (!grouped[calc.metric_name]) {
        grouped[calc.metric_name] = [];
      }
      grouped[calc.metric_name].push(calc);
    });

    return grouped;
  } catch (err) {
    console.error('Error fetching all calculations:', err);
    return {};
  }
}

/**
 * Update a calculation by ID
 */
export async function updateCalculation(
  calculationId: number,
  metricValue: number,
  metadata?: Record<string, any>
): Promise<UserCalculation | null> {
  try {
    const { data, error } = await supabase
      .from('user_calculations')
      .update({
        metric_value: metricValue,
        metadata: metadata || null,
      })
      .eq('id', calculationId)
      .select()
      .single();

    if (error) {
      console.error('Failed to update calculation:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('Error updating calculation:', err);
    return null;
  }
}

/**
 * Delete a calculation by ID
 */
export async function deleteCalculation(calculationId: number): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('user_calculations')
      .delete()
      .eq('id', calculationId);

    if (error) {
      console.error('Failed to delete calculation:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Error deleting calculation:', err);
    return false;
  }
}

/**
 * Get summary statistics for a user's calculations
 */
export async function getCalculationStats(
  userId: string,
  metricName: string
): Promise<{
  count: number;
  sum: number;
  average: number;
  min: number;
  max: number;
} | null> {
  try {
    const { data, error } = await supabase
      .from('user_calculations')
      .select('metric_value')
      .eq('user_id', userId)
      .eq('metric_name', metricName);

    if (error) {
      console.error('Failed to fetch stats:', error);
      return null;
    }

    if (!data || data.length === 0) {
      return { count: 0, sum: 0, average: 0, min: 0, max: 0 };
    }

    const values = data.map((d: any) => d.metric_value);
    const sum = values.reduce((a: number, b: number) => a + b, 0);

    return {
      count: data.length,
      sum,
      average: sum / data.length,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  } catch (err) {
    console.error('Error calculating stats:', err);
    return null;
  }
}
