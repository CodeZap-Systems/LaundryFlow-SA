'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, ArrowLeft, Star, MapPin, Clock, DollarSign } from 'lucide-react';
import { ReviewDisplay } from '@/components/OrderReview';

interface BeautyAppointmentDetail {
  id: string;
  customerId: string;
  customer?: {
    id: string;
    name: string;
    phone: string;
    email: string;
  };
  stylistId: string;
  stylist?: {
    id: string;
    name: string;
    beautyProfile?: {
      specialization: string;
      rating?: number;
    };
  };
  serviceId: string;
  service?: {
    id: string;
    name: string;
    description: string;
    basePrice: number;
    estimatedTime: number;
  };
  appointmentDate: string;
  appointmentTime: string;
  duration: number;
  status: string;
  notes?: string;
  customerRating?: number;
  customerFeedback?: string;
  createdAt: string;
}

const APPOINTMENT_STATUSES = {
  CONFIRMED: { label: 'Confirmed', color: 'bg-blue-100 text-blue-800' },
  IN_PROGRESS: { label: 'In Progress', color: 'bg-purple-100 text-purple-800' },
  COMPLETED: { label: 'Completed', color: 'bg-green-100 text-green-800' },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-800' },
};

export default function AppointmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = params?.id;

  const [appointment, setAppointment] = useState<BeautyAppointmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchAppointment = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/beautyflow/appointments/${appointmentId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error('Failed to fetch appointment');

        const data = await response.json();
        setAppointment(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch appointment');
      } finally {
        setLoading(false);
      }
    };

    if (appointmentId) {
      fetchAppointment();
    }
  }, [appointmentId]);

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      setUpdating(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/beautyflow/appointments/${appointmentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) throw new Error('Failed to update appointment');

      const data = await response.json();
      setAppointment(data.appointment);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update appointment');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="min-h-screen p-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-800">{error || 'Appointment not found'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusConfig = APPOINTMENT_STATUSES[appointment.status as keyof typeof APPOINTMENT_STATUSES];

  return (
    <div className="min-h-screen p-6 bg-gray-50 space-y-6">
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {/* Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {appointment.service?.name}
              </h1>
              <p className="text-gray-600">Appointment #{appointment.id.slice(0, 8)}</p>
            </div>
            <Badge className={statusConfig?.color || 'bg-gray-100'}>
              {statusConfig?.label || 'Unknown'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">DATE & TIME</p>
              <p className="text-lg font-semibold text-gray-900">
                {new Date(appointment.appointmentDate).toLocaleDateString()}
              </p>
              <p className="text-gray-600">{appointment.appointmentTime}</p>
            </div>

            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">DURATION</p>
              <p className="text-lg font-semibold text-gray-900">{appointment.duration} min</p>
            </div>

            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">PRICE</p>
              <p className="text-lg font-semibold text-gray-900">
                ZWL{appointment.service?.basePrice || 0}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">STYLIST</p>
              <p className="text-lg font-semibold text-gray-900">{appointment.stylist?.name}</p>
              <p className="text-sm text-gray-600">{appointment.stylist?.beautyProfile?.specialization}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="customer">Customer</TabsTrigger>
          <TabsTrigger value="stylist">Stylist</TabsTrigger>
          {appointment.status === 'COMPLETED' && (
            <TabsTrigger value="review">Review</TabsTrigger>
          )}
        </TabsList>

        {/* Details Tab */}
        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle>Appointment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Service Description</h3>
                <p className="text-gray-700">{appointment.service?.description}</p>
              </div>

              {appointment.notes && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Special Notes</h3>
                  <p className="text-gray-700">{appointment.notes}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Created</p>
                  <p className="text-gray-900">{new Date(appointment.createdAt).toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Customer Tab */}
        <TabsContent value="customer">
          <Card>
            <CardHeader>
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-1">Name</p>
                <p className="text-gray-900 text-lg font-semibold">{appointment.customer?.name}</p>
              </div>
              {appointment.customer?.phone && (
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Phone</p>
                  <a href={`tel:${appointment.customer.phone}`} className="text-blue-600 hover:underline">
                    {appointment.customer.phone}
                  </a>
                </div>
              )}
              {appointment.customer?.email && (
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-1">Email</p>
                  <a href={`mailto:${appointment.customer.email}`} className="text-blue-600 hover:underline">
                    {appointment.customer.email}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stylist Tab */}
        <TabsContent value="stylist">
          <Card>
            <CardHeader>
              <CardTitle>Stylist Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-1">Name</p>
                <p className="text-gray-900 text-lg font-semibold">{appointment.stylist?.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-semibold mb-1">Specialization</p>
                <p className="text-gray-900">{appointment.stylist?.beautyProfile?.specialization}</p>
              </div>
              {appointment.stylist?.beautyProfile?.rating && (
                <div>
                  <p className="text-sm text-gray-600 font-semibold mb-2">Rating</p>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= Math.round(appointment.stylist!.beautyProfile!.rating!)
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-semibold">
                      {appointment.stylist.beautyProfile.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Review Tab (only for completed appointments) */}
        {appointment.status === 'COMPLETED' && (
          <TabsContent value="review">
            <Card>
              <CardHeader>
                <CardTitle>Rate Your Experience</CardTitle>
                <CardDescription>
                  {appointment.customerRating
                    ? 'You have already reviewed this appointment'
                    : 'Share your feedback about the service'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {appointment.customerRating ? (
                  <ReviewDisplay
                    rating={appointment.customerRating}
                    comment={appointment.customerFeedback}
                    customerName={appointment.customer?.name}
                  />
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>Submit a review to help other customers find great stylists</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Actions */}
      {!['COMPLETED', 'CANCELLED'].includes(appointment.status) && (
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 flex-wrap">
              {appointment.status === 'CONFIRMED' && (
                <>
                  <Button
                    onClick={() => handleStatusUpdate('IN_PROGRESS')}
                    disabled={updating}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    Start Service
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate('CANCELLED')}
                    disabled={updating}
                    variant="outline"
                    className="text-red-600 border-red-300 hover:bg-red-50"
                  >
                    Cancel Appointment
                  </Button>
                </>
              )}
              {appointment.status === 'IN_PROGRESS' && (
                <Button
                  onClick={() => handleStatusUpdate('COMPLETED')}
                  disabled={updating}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Mark Complete
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
