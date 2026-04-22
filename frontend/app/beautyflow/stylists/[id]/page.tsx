'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Star, ArrowLeft, Clock, Award, Loader2 } from 'lucide-react';
import { StylistCalendar } from '@/components/StylistCalendar';
import { ReviewDisplay } from '@/components/OrderReview';

interface BeautyProfile {
  specialization: string;
  yearsExperience?: number;
  rating?: number;
  bio?: string;
}

interface AvailabilitySlot {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface Review {
  id: string;
  appointmentId: string;
  customerId: string;
  customerName?: string;
  rating: number;
  feedback?: string;
  createdAt: string;
}

interface Stylist {
  id: string;
  userId: string;
  name: string;
  beautyProfile?: BeautyProfile;
  availabilitySlots?: AvailabilitySlot[];
  reviews?: Review[];
}

const dayNames = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function StylistDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [stylist, setStylist] = useState<Stylist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const id = params?.id as string;

  useEffect(() => {
    if (id) {
      fetchStylist();
    }
  }, [id]);

  const fetchStylist = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/beautyflow/stylists/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch stylist details');
      }

      const data = await response.json();
      setStylist(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stylist');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
      </div>
    );
  }

  if (error || !stylist) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-6"
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700">{error || 'Stylist not found'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const activeSlots = stylist.availabilitySlots || [];
  const groupedByDay = activeSlots.reduce(
    (acc: Record<number, AvailabilitySlot[]>, slot) => {
      if (!acc[slot.dayOfWeek]) {
        acc[slot.dayOfWeek] = [];
      }
      acc[slot.dayOfWeek].push(slot);
      return acc;
    },
    {}
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Stylists
        </Button>

        {/* Main Profile Card */}
        <Card className="mb-8 shadow-lg">
          <CardContent className="pt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Left: Profile Info */}
              <div className="md:col-span-2">
                <div className="mb-6">
                  <h1 className="text-4xl font-bold text-gray-900 mb-2">
                    {stylist.name}
                  </h1>
                  {stylist.beautyProfile?.specialization && (
                    <p className="text-lg text-gray-600 mb-4">
                      {stylist.beautyProfile.specialization}
                    </p>
                  )}

                  {stylist.beautyProfile?.bio && (
                    <p className="text-gray-600 mb-4">
                      {stylist.beautyProfile.bio}
                    </p>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-8">
                  <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold text-gray-900">
                        {stylist.beautyProfile?.rating?.toFixed(1) || 'New'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">Rating</p>
                  </div>

                  {stylist.beautyProfile?.yearsExperience && (
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Award className="w-5 h-5 text-blue-600" />
                        <span className="font-semibold text-gray-900">
                          {stylist.beautyProfile.yearsExperience}+
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">Years Experience</p>
                    </div>
                  )}

                  <div className="bg-gradient-to-br from-pink-50 to-rose-50 p-4 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl font-bold text-gray-900">
                        {stylist.availabilitySlots?.length || 0}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">Availability Slots</p>
                  </div>
                </div>
              </div>

              {/* Right: Book Button */}
              <div className="md:col-span-1">
                <Card className="bg-gradient-to-br from-rose-50 to-pink-50 border-rose-200 sticky top-6">
                  <CardHeader>
                    <CardTitle className="text-2xl text-rose-700">
                      Ready to Book?
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Button
                      className="w-full mb-6 bg-rose-600 hover:bg-rose-700"
                      onClick={() =>
                        router.push(`/beautyflow/booking?stylistId=${stylist.id}`)
                      }
                    >
                      Book an Appointment
                    </Button>
                    <p className="text-sm text-gray-600 text-center">
                      Complete your appointment booking with {stylist.name}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="availability" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="availability">Availability</TabsTrigger>
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="reviews">
              Reviews ({stylist.reviews?.length || 0})
            </TabsTrigger>
          </TabsList>

          {/* Availability Tab */}
          <TabsContent value="availability">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Working Hours
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                    const slots = groupedByDay[day] || [];
                    return (
                      <div key={day} className="p-4 bg-gray-50 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2">
                          {dayNames[day]}
                        </h4>
                        {slots.length > 0 ? (
                          <div className="space-y-1">
                            {slots.map((slot) => (
                              <p
                                key={slot.id}
                                className="text-sm text-gray-600"
                              >
                                {slot.startTime} - {slot.endTime}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Not available</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Calendar Tab */}
          <TabsContent value="calendar">
            <Card>
              <CardHeader>
                <CardTitle>Booking Calendar</CardTitle>
                <CardDescription>
                  View and book available appointment times
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StylistCalendar
                  stylistId={stylist.id}
                  selectedDate={new Date()}
                  onSelectSlot={() => {}}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews">
            <Card>
              <CardHeader>
                <CardTitle>Customer Reviews</CardTitle>
                <CardDescription>
                  {stylist.reviews?.length || 0} review
                  {stylist.reviews && stylist.reviews.length !== 1
                    ? 's'
                    : ''}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stylist.reviews && stylist.reviews.length > 0 ? (
                  <div className="space-y-6">
                    {stylist.reviews.map((review) => (
                      <div
                        key={review.id}
                        className="pb-6 border-b last:border-b-0"
                      >
                        <ReviewDisplay
                          rating={review.rating}
                          comment={review.feedback}
                          customerName={review.customerName}
                        />
                        <p className="text-xs text-gray-500 mt-3">
                          {new Date(
                            review.createdAt
                          ).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-8">
                    No reviews yet. Be the first to review {stylist.name}!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
