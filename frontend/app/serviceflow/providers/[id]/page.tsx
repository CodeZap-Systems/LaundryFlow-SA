"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  MapPin,
  Star,
  AlertCircle,
  Award,
  Clock,
  Briefcase,
  CheckCircle,
  Calendar,
  Plus,
} from "lucide-react";

interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  reviewer: {
    id: string;
    name: string;
  };
}

interface ServiceProvider {
  id: string;
  userId: string;
  hourlyRate: number;
  yearsExperience: number;
  certifications?: string[];
  location?: string;
  bio?: string;
  isAvailable: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  categories: Array<{
    id: string;
    name: string;
  }>;
  schedules: Array<{
    id: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
  reviews: Review[];
}

export default function ProviderDetailPage() {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const router = useRouter();
  const params = useParams();
  const providerId = params.id as string;

  const [provider, setProvider] = useState<ServiceProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (!user) {
      router.push("/login");
      return;
    }
    fetchProviderDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProviderDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/providers/${providerId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch provider details");
      }

      const data = await response.json();
      setProvider(data.data);
      if (data.data.categories.length > 0) {
        setSelectedCategory(data.data.categories[0].id);
      }
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load provider");
    } finally {
      setLoading(false);
    }
  };

  const handleBookService = () => {
    if (!selectedCategory) {
      alert("Please select a service category");
      return;
    }
    router.push(
      `/serviceflow/appointments/new?providerId=${providerId}&categoryId=${selectedCategory}`,
    );
  };

  const getDayName = (dayOfWeek: number): string => {
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    return days[dayOfWeek] || "";
  };

  const getAverageRating = (): number => {
    if (!provider || provider.reviews.length === 0) return 0;
    const sum = provider.reviews.reduce(
      (acc, review) => acc + review.rating,
      0,
    );
    return sum / provider.reviews.length;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-5xl mx-auto">
          <Button variant="outline" className="mb-6" disabled>
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card className="animate-pulse">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="h-8 bg-gray-300 rounded w-1/3" />
                <div className="h-24 bg-gray-200 rounded" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !provider) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-5xl mx-auto">
          <Button
            variant="outline"
            className="mb-6"
            onClick={() => router.back()}
          >
            <ArrowLeft className="mr-2 w-4 h-4" />
            Back
          </Button>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-700">{error || "Provider not found"}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const avgRating = getAverageRating();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-5xl mx-auto">
        <Button
          variant="outline"
          className="mb-6"
          onClick={() => router.back()}
        >
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Providers
        </Button>

        {/* Header Card */}
        <Card className="mb-6 border-0 shadow-lg">
          <CardContent className="pt-8 pb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
              {/* Profile Section */}
              <div className="md:col-span-2">
                <div className="flex items-start gap-6 mb-6">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-4xl font-bold">
                    {provider.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                      {provider.user.name}
                    </h1>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-5 h-5 ${
                              i < Math.floor(avgRating)
                                ? "text-amber-400 fill-amber-400"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                        <span className="ml-2 font-semibold text-gray-900">
                          {avgRating.toFixed(1)}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-gray-600">
                        {provider.reviewCount} reviews
                      </Badge>
                      {provider.isAvailable && (
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Available
                        </Badge>
                      )}
                    </div>
                    {provider.location && (
                      <p className="text-gray-600 flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        {provider.location}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bio */}
                {provider.bio && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-gray-700">{provider.bio}</p>
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              <div className="space-y-4">
                <Card className="border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <span className="text-sm text-gray-600">Hourly Rate</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                      {provider.hourlyRate} ZAR
                    </p>
                  </CardContent>
                </Card>

                <Card className="border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Award className="w-5 h-5 text-blue-600" />
                      <span className="text-sm text-gray-600">Experience</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                      {provider.yearsExperience} years
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-6">
            {/* Services */}
            {provider.categories.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5" />
                    Services Offered
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {provider.categories.map((category) => (
                      <Button
                        key={category.id}
                        variant={
                          selectedCategory === category.id
                            ? "default"
                            : "outline"
                        }
                        className={`justify-start h-auto py-2 px-4 ${
                          selectedCategory === category.id ? "bg-blue-600" : ""
                        }`}
                        onClick={() => setSelectedCategory(category.id)}
                      >
                        <CheckCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                        <span className="text-left">{category.name}</span>
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Working Hours */}
            {provider.schedules.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Working Hours
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {provider.schedules
                      .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
                      .map((schedule) => (
                        <div
                          key={schedule.id}
                          className="flex justify-between items-center p-3 bg-gray-50 rounded"
                        >
                          <span className="font-medium text-gray-900">
                            {getDayName(schedule.dayOfWeek)}
                          </span>
                          <span className="text-gray-600">
                            {schedule.startTime} - {schedule.endTime}
                          </span>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Certifications */}
            {provider.certifications && provider.certifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="w-5 h-5" />
                    Certifications
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {provider.certifications.map((cert, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 text-gray-700"
                      >
                        <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                        {cert}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Reviews */}
            {provider.reviews.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="w-5 h-5" />
                    Customer Reviews ({provider.reviews.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {provider.reviews.slice(0, 5).map((review) => (
                      <div
                        key={review.id}
                        className="pb-4 border-b border-gray-200 last:border-b-0"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {review.reviewer.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${
                                  i < review.rating
                                    ? "text-amber-400 fill-amber-400"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {review.comment && (
                          <p className="text-gray-700 text-sm">
                            {review.comment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar: Book Service */}
          <div>
            <Card className="sticky top-6 border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Ready to book?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedCategory && (
                  <div className="p-3 bg-blue-100 rounded-lg border border-blue-300">
                    <p className="text-sm text-gray-600 mb-1">
                      Selected Service
                    </p>
                    <p className="font-semibold text-gray-900">
                      {
                        provider.categories.find(
                          (c) => c.id === selectedCategory,
                        )?.name
                      }
                    </p>
                  </div>
                )}

                <div className="p-3 bg-white rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Estimated Cost</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {provider.hourlyRate}
                    <span className="text-sm font-normal text-gray-600">
                      {" "}
                      ZAR/hour
                    </span>
                  </p>
                </div>

                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base font-semibold"
                  onClick={handleBookService}
                  disabled={!selectedCategory}
                >
                  <Plus className="mr-2 w-4 h-4" />
                  Book Service
                </Button>

                <p className="text-xs text-gray-600 text-center">
                  Flexible scheduling · Secure payment · Customer support
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
