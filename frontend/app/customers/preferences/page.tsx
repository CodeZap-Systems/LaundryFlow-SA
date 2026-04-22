'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, Mail, MessageSquare, Clock, AlertCircle, CheckCircle } from 'lucide-react';

interface Preferences {
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  notificationTime: string;
  marketingEmails: boolean;
  orderUpdates: boolean;
  promoNotifications: boolean;
  loyaltyNotifications: boolean;
  invoiceEmail: boolean;
}

interface NotificationPreset {
  id: string;
  label: string;
  description: string;
  settings: Partial<Preferences>;
}

export default function PreferencesPage() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<Preferences>({
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: true,
    notificationTime: '09:00',
    marketingEmails: false,
    orderUpdates: true,
    promoNotifications: false,
    loyaltyNotifications: true,
    invoiceEmail: true,
  });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const notificationPresets: NotificationPreset[] = [
    {
      id: 'essential',
      label: 'Essential Only',
      description: 'Only order updates and account alerts',
      settings: {
        orderUpdates: true,
        promoNotifications: false,
        marketingEmails: false,
        emailNotifications: true,
        smsNotifications: false,
        pushNotifications: false,
      },
    },
    {
      id: 'balanced',
      label: 'Balanced',
      description: 'Order updates + important promotions',
      settings: {
        orderUpdates: true,
        promoNotifications: true,
        marketingEmails: false,
        emailNotifications: true,
        smsNotifications: true,
        pushNotifications: true,
      },
    },
    {
      id: 'all',
      label: 'Everything',
      description: 'All notifications enabled',
      settings: {
        orderUpdates: true,
        promoNotifications: true,
        marketingEmails: true,
        emailNotifications: true,
        smsNotifications: true,
        pushNotifications: true,
        loyaltyNotifications: true,
      },
    },
  ];

  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/login');
          return;
        }

        const response = await fetch('/api/users/me/preferences', {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setPreferences({ ...preferences, ...data.data });
        }
        setLoading(false);
      } catch (err) {
        console.error('Failed to fetch preferences:', err);
        setLoading(false);
      }
    };

    fetchPreferences();
  }, []);

  const handleToggle = (key: keyof Preferences) => {
    setPreferences(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
    setSaved(false);
  };

  const handleTimeChange = (time: string) => {
    setPreferences(prev => ({
      ...prev,
      notificationTime: time,
    }));
    setSaved(false);
  };

  const applyPreset = (preset: NotificationPreset) => {
    setPreferences(prev => ({
      ...prev,
      ...preset.settings,
    }));
    setSaved(false);
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/users/me/preferences', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      });

      if (!response.ok) throw new Error('Failed to save preferences');
      
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Notification Preferences</h1>
            <p className="text-slate-600 mt-1">Control how and when you receive notifications</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {saved && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-6 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <p className="text-green-800">Preferences saved successfully</p>
            </CardContent>
          </Card>
        )}

        {/* Quick Presets */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Quick Presets
            </CardTitle>
            <CardDescription>Select a preset to quickly configure your preferences</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {notificationPresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  className="p-4 border border-slate-300 rounded-lg text-left hover:border-blue-500 hover:bg-blue-50 transition-all"
                >
                  <h3 className="font-semibold text-slate-900">{preset.label}</h3>
                  <p className="text-sm text-slate-600 mt-1">{preset.description}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notification Channels */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Notification Channels
            </CardTitle>
            <CardDescription>Choose how you want to receive notifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Email */}
            <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3 flex-1">
                <Mail className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-medium text-slate-900">Email Notifications</p>
                  <p className="text-sm text-slate-600">Receive updates via email</p>
                </div>
              </div>
              <button
                onClick={() => handleToggle('emailNotifications')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  preferences.emailNotifications ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    preferences.emailNotifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* SMS */}
            <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3 flex-1">
                <MessageSquare className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-slate-900">SMS Notifications</p>
                  <p className="text-sm text-slate-600">Receive quick updates via SMS</p>
                </div>
              </div>
              <button
                onClick={() => handleToggle('smsNotifications')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  preferences.smsNotifications ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    preferences.smsNotifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Push */}
            <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3 flex-1">
                <Bell className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="font-medium text-slate-900">Push Notifications</p>
                  <p className="text-sm text-slate-600">Receive browser notifications</p>
                </div>
              </div>
              <button
                onClick={() => handleToggle('pushNotifications')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  preferences.pushNotifications ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    preferences.pushNotifications ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Notification Types */}
        <Card>
          <CardHeader>
            <CardTitle>Notification Types</CardTitle>
            <CardDescription>Choose which types of notifications you want to receive</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { key: 'orderUpdates', label: 'Order Updates', description: 'Status changes on your orders' },
              { key: 'promoNotifications', label: 'Special Promotions', description: 'New deals and limited offers' },
              { key: 'marketingEmails', label: 'Marketing Emails', description: 'News and product recommendations' },
              { key: 'loyaltyNotifications', label: 'Loyalty Rewards', description: 'Points earned and tier achievements' },
              { key: 'invoiceEmail', label: 'Invoice Emails', description: 'Receive invoices and receipts' },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                <div>
                  <p className="font-medium text-slate-900">{item.label}</p>
                  <p className="text-sm text-slate-600">{item.description}</p>
                </div>
                <button
                  onClick={() => handleToggle(item.key as keyof Preferences)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    preferences[item.key as keyof Preferences] ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      preferences[item.key as keyof Preferences] ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Notification Time */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Preferred Notification Time
            </CardTitle>
            <CardDescription>When should we send you notifications? (Daily digest)</CardDescription>
          </CardHeader>
          <CardContent>
            <input
              type="time"
              value={preferences.notificationTime}
              onChange={(e) => handleTimeChange(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-sm text-slate-600 mt-3">
              We'll send you a daily digest at your preferred time to keep you updated without too many interruptions.
            </p>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex gap-3">
          <Button 
            onClick={handleSave}
            className="flex-1 bg-blue-600 hover:bg-blue-700 h-10 text-base"
          >
            Save Preferences
          </Button>
          <Button 
            onClick={() => router.push('/customers/dashboard')}
            variant="outline"
            className="flex-1 h-10 text-base"
          >
            Back to Dashboard
          </Button>
        </div>

        {/* Privacy Notice */}
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="pt-6">
            <p className="text-sm text-slate-700">
              🔒 <strong>Privacy:</strong> Your notification preferences are stored securely and never shared with third parties. You can change these settings at any time.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
