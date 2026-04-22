"use client";

import { useEffect, useState } from "react";
import { getLoyaltyRewards, LoyaltyReward } from "@/lib/api";
import { Gift, Info, Trophy } from "lucide-react";

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className="text-blue-600 p-3 bg-blue-50 rounded-lg">{icon}</div>
      </div>
    </div>
  );
}

function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {[...Array(count)].map((_, index) => (
        <div
          key={index}
          className="h-20 rounded-lg bg-gray-200 animate-pulse"
        />
      ))}
    </div>
  );
}

export default function LoyaltyPage() {
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRewards = async () => {
      try {
        setLoading(true);
        const rewardsData = await getLoyaltyRewards();
        setRewards(rewardsData);
        setError(null);
      } catch (err) {
        console.error(err);
        setError("Failed to load loyalty data");
      } finally {
        setLoading(false);
      }
    };

    fetchRewards();
  }, []);

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg text-red-800">
        {error}
      </div>
    );
  }

  const activeRewards = rewards.filter((reward) => reward.isActive).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Loyalty Program</h1>
        <p className="text-gray-600 mt-1">
          LaundryFlow rewards catalogue for staff reference.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          label="Available Rewards"
          value={loading ? "..." : rewards.length}
          icon={<Gift size={24} />}
        />
        <StatCard
          label="Active Rewards"
          value={loading ? "..." : activeRewards}
          icon={<Trophy size={24} />}
        />
        <StatCard
          label="Program Mode"
          value="Read Only"
          icon={<Info size={24} />}
        />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-900 text-sm">
        Reward editing and loyalty analytics are hidden until the remaining
        LaundryFlow admin loyalty endpoints are completed in the backend.
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Rewards</h2>

        {loading ? (
          <SkeletonRows />
        ) : rewards.length === 0 ? (
          <p className="py-8 text-center text-gray-500">
            No rewards configured.
          </p>
        ) : (
          <div className="space-y-3">
            {rewards.map((reward) => (
              <div
                key={reward.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-gray-900">
                      {reward.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        reward.isActive
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {reward.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    {reward.description}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-blue-700">
                    {reward.pointsCost} points
                  </p>
                  <p className="text-sm text-gray-500">
                    {reward.discountPercent > 0
                      ? `${reward.discountPercent}% discount`
                      : "Reward item"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
