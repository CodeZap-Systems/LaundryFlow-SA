"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Star, Search, Wrench } from "lucide-react";

interface ServiceProvider {
  id: string;
  userId: string;
  serviceCategories: string;
  bio?: string;
  rating: number;
  totalReviews: number;
  isAvailable: boolean;
  yearsExperience: number;
  hourlyRate: number;
  user: {
    name: string;
    phone: string;
  };
}

export default function ServiceProvidersPage() {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const router = useRouter();
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [filteredProviders, setFilteredProviders] = useState<ServiceProvider[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);

  useEffect(() => {
    fetchProviders();
    const user = localStorage.getItem("user");
    if (!user) {
      router.push("/login");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    filterProviders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providers, searchTerm, availableOnly]);

  const fetchProviders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/serviceflow/providers`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch providers");
      }

      const data = await response.json();
      setProviders(data.data || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load providers");
      setProviders([]);
    } finally {
      setLoading(false);
    }
  };

  const filterProviders = () => {
    let results = providers;

    if (searchTerm) {
      results = results.filter(
        (provider) =>
          provider.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          provider.bio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          JSON.parse(provider.serviceCategories || "[]").some((cat: string) =>
            cat.toLowerCase().includes(searchTerm.toLowerCase()),
          ),
      );
    }

    if (availableOnly) {
      results = results.filter((provider) => provider.isAvailable);
    }

    setFilteredProviders(results);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Wrench className="w-10 h-10 text-blue-600" />
            ServiceFlow
          </h1>
          <p className="text-gray-600">
            Find professional service providers for any job
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    placeholder="Search providers by name or service..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="flex gap-4 items-center">
                <Button
                  variant={availableOnly ? "default" : "outline"}
                  onClick={() => setAvailableOnly(!availableOnly)}
                  className={`flex-shrink-0 ${availableOnly ? "bg-blue-600" : ""}`}
                >
                  {availableOnly ? "✓ " : ""}Available Only
                </Button>
                <Button
                  variant="outline"
                  onClick={fetchProviders}
                  className="flex-shrink-0"
                >
                  Refresh
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Error State */}
        {error && (
          <Card className="mb-8 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-700">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-32 bg-gray-200 rounded mb-4" />
                  <div className="h-4 bg-gray-200 rounded mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Providers Grid */}
        {!loading && filteredProviders.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProviders.map((provider) => {
              const categories = JSON.parse(provider.serviceCategories || "[]");
              return (
                <div
                  key={provider.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() =>
                    router.push(`/serviceflow/providers/${provider.id}`)
                  }
                >
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <CardTitle className="text-xl text-gray-900">
                            {provider.user.name}
                          </CardTitle>
                          <CardDescription className="text-gray-600 mt-1">
                            {provider.yearsExperience}+ years experience
                          </CardDescription>
                        </div>
                        <Badge
                          variant={
                            provider.isAvailable ? "default" : "secondary"
                          }
                          className={provider.isAvailable ? "bg-green-600" : ""}
                        >
                          {provider.isAvailable ? "Available" : "Unavailable"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {/* Rating */}
                      <div className="flex items-center gap-2 mb-4">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < Math.round(provider.rating)
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-gray-300"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-gray-600">
                          {provider.rating.toFixed(1)} ({provider.totalReviews}{" "}
                          reviews)
                        </span>
                      </div>

                      {/* Bio */}
                      {provider.bio && (
                        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                          {provider.bio}
                        </p>
                      )}

                      {/* Categories */}
                      <div className="flex flex-wrap gap-2 mb-4">
                        {categories.slice(0, 3).map((category: string) => (
                          <Badge
                            key={category}
                            variant="outline"
                            className="text-xs"
                          >
                            {category.replace(/_/g, " ")}
                          </Badge>
                        ))}
                        {categories.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{categories.length - 3} more
                          </Badge>
                        )}
                      </div>

                      {/* Rate */}
                      <p className="text-sm text-gray-600 mb-4 font-semibold">
                        💰 {provider.hourlyRate} ZAR/hour
                      </p>

                      {/* Contact */}
                      <p className="text-sm text-gray-600 mb-4">
                        📞 {provider.user.phone}
                      </p>

                      {/* Book Button */}
                      {provider.isAvailable && (
                        <Button
                          className="w-full bg-blue-600 hover:bg-blue-700"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(
                              `/serviceflow/appointments/new?providerId=${provider.id}`,
                            );
                          }}
                        >
                          Book Service
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredProviders.length === 0 && (
          <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-gray-600 text-lg mb-4">
                {providers.length === 0
                  ? "No service providers available yet"
                  : "No providers match your search"}
              </p>
              {searchTerm && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("");
                    setAvailableOnly(false);
                  }}
                >
                  Clear filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="mt-12 text-center text-gray-600">
          <p>
            Showing{" "}
            <span className="font-semibold text-gray-900">
              {filteredProviders.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-900">
              {providers.length}
            </span>{" "}
            providers
          </p>
        </div>
      </div>
    </div>
  );
}
