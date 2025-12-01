import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertTriangle, Info, Clock, Train, Construction, CheckCircle } from "lucide-react";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface RemoteAlert {
  id: string;
  type: 'warning' | 'info' | 'urgent' | 'success';
  title: string;
  message: string;
  created_at: string;
  platform?: string;
}

interface Alert {
  id: string;
  type: 'warning' | 'info' | 'urgent' | 'success';
  title: string;
  message: string;
  time: string;
  platform?: string;
  isRead: boolean;
}

const noopAlerts: Alert[] = [];

const getAlertIcon = (type: string) => {
  switch (type) {
    case 'urgent': return <AlertTriangle className="h-4 w-4" />;
    case 'warning': return <Construction className="h-4 w-4" />;
    case 'info': return <Info className="h-4 w-4" />;
    case 'success': return <CheckCircle className="h-4 w-4" />;
    default: return <Bell className="h-4 w-4" />;
  }
};

const getAlertColor = (type: string) => {
  switch (type) {
    case 'urgent': return 'destructive';
    case 'warning': return 'warning';
    case 'info': return 'info';
    case 'success': return 'success';
    default: return 'secondary';
  }
};

export const AlertsPanel = () => {
  const [alerts, setAlerts] = useState<Alert[]>(noopAlerts);
  const unreadCount = alerts.filter(alert => !alert.isRead).length;

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const localApi = (import.meta as any).env?.VITE_LOCAL_API_URL as string | undefined;
        if (localApi) {
          const r = await fetch(`${localApi.replace(/\/$/, '')}/alerts`);
          if (!r.ok) throw new Error(await r.text());
          const json = await r.json();
          setAlerts((json.alerts || []).map((a: RemoteAlert) => ({
            id: a.id,
            type: a.type,
            title: a.title,
            message: a.message,
            time: new Date(a.created_at).toLocaleString(),
            platform: a.platform,
            isRead: false
          })));
          return;
        }

        // Fallback: use Supabase client
        const { data, error } = await (supabase
          .from('alerts')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(20) as any);
        if (error) throw error;
        setAlerts((data || []).map((a: any) => ({
          id: a.id,
          type: a.type,
          title: a.description || a.type,
          message: a.description,
          time: new Date(a.created_at).toLocaleString(),
          platform: a.platform,
          isRead: false
        })));
      } catch (err) {
        console.error('Failed to load alerts', err);
      }
    };
    fetchAlerts();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Station Alerts</h2>
          <p className="text-muted-foreground">
            {unreadCount} unread notifications
          </p>
        </div>
        <Button variant="outline" size="sm">
          Mark All Read
        </Button>
      </div>

      <div className="space-y-3">
        {alerts.map((alert) => (
          <Card 
            key={alert.id}
            className={`p-4 transition-all duration-200 hover:shadow-facility border-l-4 ${
              !alert.isRead 
                ? `border-l-${getAlertColor(alert.type)} bg-${getAlertColor(alert.type)}/5` 
                : 'border-l-muted bg-muted/20'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                !alert.isRead 
                  ? `bg-${getAlertColor(alert.type)}/10 text-${getAlertColor(alert.type)}` 
                  : 'bg-muted text-muted-foreground'
              }`}>
                {getAlertIcon(alert.type)}
              </div>
              
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className={`font-semibold ${!alert.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {alert.title}
                    </h3>
                    {alert.platform && (
                      <Badge variant="outline" className="mt-1 text-xs">
                        <Train className="h-3 w-3 mr-1" />
                        {alert.platform}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={getAlertColor(alert.type) as "default" | "secondary" | "destructive" | "outline"}
                      className="text-xs"
                    >
                      {alert.type}
                    </Badge>
                    {!alert.isRead && (
                      <div className="w-2 h-2 bg-accent rounded-full" />
                    )}
                  </div>
                </div>
                
                <p className={`text-sm mb-3 ${!alert.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {alert.message}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {alert.time}
                  </div>
                  
                  {!alert.isRead && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" className="h-7 px-3 text-xs">
                        Dismiss
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 px-3 text-xs">
                        View Details
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {alerts.length === 0 && (
        <Card className="p-8 text-center">
          <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-2">No alerts</h3>
          <p className="text-muted-foreground">You're all caught up! We'll notify you of any important updates.</p>
        </Card>
      )}
    </div>
  );
};