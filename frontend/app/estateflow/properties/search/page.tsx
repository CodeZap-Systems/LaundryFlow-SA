"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Loader,
  AlertCircle,
  Download,
  MessageCircle,
  MapPin,
} from "lucide-react";
import {
  searchProperty24,
  searchPrivateProperty,
  searchAddProp,
  suggestEstateAreas,
  syncProperty24Properties,
  syncPrivatePropertyListings,
  syncAddPropListings,
  PortalSearchResult,
} from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

type PortalTab = "property24" | "privateproperty" | "addprop";

type SearchResponseShape = {
  data?: {
    results?: PortalSearchResult[];
    totalCount?: number;
    page?: number;
    pageSize?: number;
  };
  cache?: {
    hit?: boolean;
    stale?: boolean;
  };
};

export default function PropertySearchPage() {
  const [activeTab, setActiveTab] = useState<PortalTab>("addprop");
  const [journeyStage, setJourneyStage] = useState<"ask-area" | "results">(
    "ask-area",
  );
  const [areaInput, setAreaInput] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [areaSuggestions, setAreaSuggestions] = useState<string[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [formData, setFormData] = useState({
    minPrice: "",
    maxPrice: "",
    propertyType: "",
    minBedrooms: "",
  });
  const [results, setResults] = useState<PortalSearchResult[]>([]);
  const [isStaleResponse, setIsStaleResponse] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 12,
    total: 0,
  });

  const areaSuggestionCacheRef = useRef<Map<string, string[]>>(new Map());
  const searchCacheRef = useRef<
    Map<
      string,
      {
        results: PortalSearchResult[];
        page: number;
        pageSize: number;
        total: number;
      }
    >
  >(new Map());

  const areaHint = useMemo(() => {
    return selectedArea
      ? `Showing ${activeTab} listings around ${selectedArea}`
      : "Start by choosing an area";
  }, [selectedArea, activeTab]);

  useEffect(() => {
    if (journeyStage !== "ask-area") return;

    const query = areaInput.trim();
    if (query.length < 2) {
      setAreaSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      const cacheKey = query.toLowerCase();
      const cached = areaSuggestionCacheRef.current.get(cacheKey);
      if (cached) {
        setAreaSuggestions(cached);
        return;
      }

      try {
        setSuggestionsLoading(true);
        const suggestions = await suggestEstateAreas(query, 8);
        areaSuggestionCacheRef.current.set(cacheKey, suggestions);
        setAreaSuggestions(suggestions);
      } catch {
        setAreaSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [areaInput, journeyStage]);

  const runSearch = async (page = 1) => {
    if (!selectedArea.trim()) {
      setError("Please choose an area first.");
      return;
    }

    setLoading(true);
    setError(null);

    const filters = {
      keyword: selectedArea,
      city: selectedArea,
      minPrice: formData.minPrice ? parseInt(formData.minPrice, 10) : undefined,
      maxPrice: formData.maxPrice ? parseInt(formData.maxPrice, 10) : undefined,
      propertyType: formData.propertyType || undefined,
      minBedrooms: formData.minBedrooms
        ? parseInt(formData.minBedrooms, 10)
        : undefined,
      page,
      pageSize: 12,
    };

    const cacheKey = `${activeTab}:${JSON.stringify(filters)}`;
    const cached = searchCacheRef.current.get(cacheKey);
    if (cached) {
      setResults(cached.results);
      setIsStaleResponse(false);
      setPagination({
        page: cached.page,
        pageSize: cached.pageSize,
        total: cached.total,
      });
      setLoading(false);
      return;
    }

    try {
      let response: SearchResponseShape;
      if (activeTab === "property24") {
        response = await searchProperty24(filters);
      } else if (activeTab === "privateproperty") {
        response = await searchPrivateProperty(filters);
      } else {
        response = await searchAddProp(filters);
      }

      const nextResults = response.data?.results || [];
      const nextPagination = {
        page: response.data?.page || page,
        pageSize: response.data?.pageSize || 12,
        total: response.data?.totalCount || nextResults.length,
      };

      setResults(nextResults);
      setIsStaleResponse(Boolean(response.cache?.stale));
      setPagination(nextPagination);
      searchCacheRef.current.set(cacheKey, {
        results: nextResults,
        ...nextPagination,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to search properties",
      );
      setIsStaleResponse(false);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const startAreaJourney = async (area: string) => {
    const normalized = area.trim();
    if (!normalized) return;
    setSelectedArea(normalized);
    setAreaInput(normalized);
    setJourneyStage("results");
    await runSearch(1);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch(1);
  };

  const handleSyncProperty = async (property: PortalSearchResult) => {
    setSyncing(property.id);
    try {
      const agentId = localStorage.getItem("userId");
      if (!agentId) {
        throw new Error("Agent ID not found");
      }

      if (activeTab === "property24") {
        await syncProperty24Properties({ agentId });
      } else if (activeTab === "privateproperty") {
        await syncPrivatePropertyListings({ agentId });
      } else {
        await syncAddPropListings({ agentId });
      }

      alert(`Property synced successfully!`);
      await runSearch(pagination.page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync property");
    } finally {
      setSyncing(null);
    }
  };

  const totalPages = Math.max(
    1,
    Math.ceil(pagination.total / pagination.pageSize),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Property Search</h1>
        <p className="text-gray-600 mt-1">
          Area-first property journey for faster, focused results.
        </p>
      </div>

      {journeyStage === "ask-area" && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-start gap-3">
              <MessageCircle className="text-blue-600 mt-1" size={20} />
              <div>
                <p className="font-semibold text-gray-900">
                  Hi! Which area are you looking in?
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  We will only fetch listings in that area to keep this fast.
                </p>
              </div>
            </div>

            <div className="relative">
              <Input
                type="text"
                value={areaInput}
                placeholder="Start typing an area (e.g. Sandton)"
                onChange={(e) => setAreaInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && areaSuggestions.length > 0) {
                    e.preventDefault();
                    startAreaJourney(areaSuggestions[0]);
                  }
                }}
              />
              {suggestionsLoading && (
                <Loader
                  size={16}
                  className="absolute right-3 top-3 animate-spin text-gray-400"
                />
              )}
            </div>

            {areaSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {areaSuggestions.map((area) => (
                  <button
                    key={area}
                    onClick={() => startAreaJourney(area)}
                    className="px-3 py-1.5 text-sm rounded-full border border-blue-300 bg-white hover:bg-blue-100 text-blue-800"
                  >
                    <MapPin size={12} className="inline mr-1" />
                    {area}
                  </button>
                ))}
              </div>
            )}

            <div>
              <Button
                onClick={() => startAreaJourney(areaInput)}
                disabled={!areaInput.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {journeyStage === "results" && (
        <Card className="border-emerald-200 bg-emerald-50/30">
          <CardContent className="pt-6 flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-gray-900">{areaHint}</p>
              <p className="text-sm text-gray-600 mt-1">
                Using server-side pagination and caching for speed.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setJourneyStage("ask-area");
                setIsStaleResponse(false);
                setResults([]);
                setPagination({ page: 1, pageSize: 12, total: 0 });
              }}
            >
              Change Area
            </Button>
          </CardContent>
        </Card>
      )}

      {journeyStage === "results" && (
        <>
          {/* Tab Selection */}
          <div className="flex gap-2 border-b border-gray-200">
            <button
              onClick={() => setActiveTab("property24")}
              className={`px-6 py-3 font-medium border-b-2 transition ${
                activeTab === "property24"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              Property24
            </button>
            <button
              onClick={() => setActiveTab("privateproperty")}
              className={`px-6 py-3 font-medium border-b-2 transition ${
                activeTab === "privateproperty"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              Private Property
            </button>
            <button
              onClick={() => setActiveTab("addprop")}
              className={`px-6 py-3 font-medium border-b-2 transition ${
                activeTab === "addprop"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              AddProp
            </button>
          </div>

          {/* Search Form */}
          <Card>
            <CardHeader>
              <CardTitle>Filters for {selectedArea}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSearch} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Property Type
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      value={formData.propertyType}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          propertyType: e.target.value,
                        })
                      }
                    >
                      <option value="">All Types</option>
                      <option value="APARTMENT">Apartment</option>
                      <option value="HOUSE">House</option>
                      <option value="TOWNHOUSE">Townhouse</option>
                      <option value="COMMERCIAL">Commercial</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Bedrooms
                    </label>
                    <Input
                      type="number"
                      placeholder="e.g. 2"
                      value={formData.minBedrooms}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          minBedrooms: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Min Price (ZAR)
                    </label>
                    <Input
                      type="number"
                      placeholder="e.g. 500000"
                      value={formData.minPrice}
                      onChange={(e) =>
                        setFormData({ ...formData, minPrice: e.target.value })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Price (ZAR)
                    </label>
                    <Input
                      type="number"
                      placeholder="e.g. 2000000"
                      value={formData.maxPrice}
                      onChange={(e) =>
                        setFormData({ ...formData, maxPrice: e.target.value })
                      }
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {loading ? (
                    <>
                      <Loader size={18} className="mr-2 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search size={18} className="mr-2" />
                      Refresh Results
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-start gap-3">
              <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Error</p>
                <p className="text-sm">{error}</p>
              </div>
            </div>
          )}

          {/* Search Results */}
          {results.length > 0 && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">
                  Found {pagination.total} properties in {selectedArea}
                </h2>
                <div className="flex items-center gap-2">
                  {isStaleResponse && (
                    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border border-amber-200">
                      <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-600 animate-pulse" />
                      Updating results...
                    </Badge>
                  )}
                  <Badge variant="secondary">
                    Page {pagination.page} of {totalPages}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.map((property) => (
                  <Card
                    key={property.id}
                    className="overflow-hidden hover:shadow-lg transition"
                  >
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="bg-gray-200 h-40 rounded-md flex items-center justify-center">
                          <span className="text-gray-400">No image</span>
                        </div>

                        <div>
                          <h3 className="font-bold text-gray-900 line-clamp-2">
                            {property.address}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {property.city}
                          </p>
                        </div>

                        <div className="flex gap-2 text-sm">
                          {property.bedrooms && (
                            <Badge variant="outline">
                              {property.bedrooms} Bed
                            </Badge>
                          )}
                          {property.bathrooms && (
                            <Badge variant="outline">
                              {property.bathrooms} Bath
                            </Badge>
                          )}
                        </div>

                        <div className="border-t pt-3">
                          <p className="text-2xl font-bold text-blue-600">
                            {formatCurrency(property.price)}
                          </p>
                          <p className="text-sm text-gray-600">
                            {property.propertyType}
                          </p>
                        </div>

                        <Button
                          onClick={() => handleSyncProperty(property)}
                          disabled={syncing === property.id}
                          className="w-full bg-green-600 hover:bg-green-700"
                        >
                          {syncing === property.id ? (
                            <>
                              <Loader size={18} className="mr-2 animate-spin" />
                              Importing...
                            </>
                          ) : (
                            <>
                              <Download size={18} className="mr-2" />
                              Import to LaundryFlow
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => runSearch(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={pagination.page >= totalPages || loading}
                  onClick={() => runSearch(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}

          {!loading && results.length === 0 && !error && (
            <Card>
              <CardContent className="p-12 text-center">
                <Search size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600">
                  No properties found in {selectedArea}. Try a nearby area or
                  adjust filters.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
