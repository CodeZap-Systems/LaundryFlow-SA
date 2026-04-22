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
import { Star, Search, Loader2 } from "lucide-react";
import { getBeautyStylistList, BeautyStylist } from "@/lib/api";

export default function StylelistsPage() {
  const router = useRouter();
  const [stylists, setStylists] = useState<BeautyStylist[]>([]);
  const [filteredStylists, setFilteredStylists] = useState<BeautyStylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("");

  useEffect(() => {
    fetchStylists();
  }, []);

  useEffect(() => {
    filterStylists();
  }, [stylists, searchTerm, specializationFilter]);

  const fetchStylists = async () => {
    try {
      setLoading(true);
      const data = await getBeautyStylistList();
      setStylists(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stylists");
      setStylists([]);
    } finally {
      setLoading(false);
    }
  };

  const filterStylists = () => {
    let results = stylists;

    if (searchTerm) {
      results = results.filter(
        (stylist) =>
          stylist.user?.name
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          stylist.specialties?.some((s) =>
            s.toLowerCase().includes(searchTerm.toLowerCase()),
          ),
      );
    }

    if (specializationFilter) {
      results = results.filter((stylist) =>
        stylist.specialties?.some((s) =>
          s.toLowerCase().includes(specializationFilter.toLowerCase()),
        ),
      );
    }

    setFilteredStylists(results);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Find Your Stylist
          </h1>
          <p className="text-gray-600">
            Browse stylists by specialization and rating
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    placeholder="Search stylists by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Input
                  placeholder="Filter by specialization..."
                  value={specializationFilter}
                  onChange={(e) => setSpecializationFilter(e.target.value)}
                  className="md:w-48"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("");
                    setSpecializationFilter("");
                  }}
                  disabled={!searchTerm && !specializationFilter}
                >
                  Clear Filters
                </Button>
                <Button
                  variant="outline"
                  onClick={fetchStylists}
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
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
          </div>
        )}

        {/* Stylists Grid */}
        {!loading && filteredStylists.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStylists.map((stylist) => (
              <div
                key={stylist.id}
                className="hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
                onClick={() =>
                  router.push(`/beautyflow/stylists/${stylist.id}`)
                }
              >
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <CardTitle className="text-xl text-gray-900">
                          {stylist.user?.name ?? "Stylist"}
                        </CardTitle>
                        {Array.isArray(stylist.specialties) &&
                          stylist.specialties.length > 0 && (
                            <CardDescription className="text-gray-600 mt-1">
                              {stylist.specialties.join(", ")}
                            </CardDescription>
                          )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Rating */}
                    {typeof stylist.rating === "number" && (
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= Math.round(stylist.rating || 0)
                                  ? "text-yellow-400 fill-yellow-400"
                                  : "text-gray-300"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-gray-600 font-semibold">
                          {stylist.rating?.toFixed(1) ?? "New"}
                        </span>
                      </div>
                    )}

                    {/* Bio */}
                    {/* Bio not available in current API shape */}

                    {/* Experience */}
                    {/* Years of experience not available in current API shape */}

                  {/* Availability Badge */}
                  {stylist.isAvailable && (
                    <Badge className="bg-green-600 w-fit">Available</Badge>
                  )}

                    {/* View Button */}
                    <Button
                      className="w-full bg-pink-600 hover:bg-pink-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/beautyflow/stylists/${stylist.id}`);
                      }}
                    >
                      View Profile
                    </Button>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredStylists.length === 0 && (
          <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <p className="text-gray-600 text-lg mb-4">
                {stylists.length === 0
                  ? "No stylists available yet"
                  : "No stylists match your search"}
              </p>
              {(searchTerm || specializationFilter) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("");
                    setSpecializationFilter("");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        {!loading && stylists.length > 0 && (
          <div className="mt-12 text-center text-gray-600">
            <p>
              Showing{" "}
              <span className="font-semibold text-gray-900">
                {filteredStylists.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900">
                {stylists.length}
              </span>{" "}
              stylists
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
