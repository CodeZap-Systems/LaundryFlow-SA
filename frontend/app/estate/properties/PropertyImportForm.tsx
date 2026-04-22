"use client";
// Property Import Form for Estate Dashboard
import React, { useState } from "react";

export default function PropertyImportForm() {
  const [feedUrl, setFeedUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError("");
    try {
      const res = await fetch("/api/privateproperty/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedUrl }),
      });
      const data = await res.json();
      if (data.success) {
        setResult(`Imported ${data.count} properties successfully.`);
      } else {
        setError(data.error || "Import failed");
      }
    } catch (err: any) {
      setError(err.message || "Import failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleImport}
      className="mb-4 p-4 bg-gray-50 rounded border"
    >
      <label className="block mb-2 font-semibold">
        PrivateProperty Feed URL:
      </label>
      <input
        type="text"
        value={feedUrl}
        onChange={(e) => setFeedUrl(e.target.value)}
        className="border rounded px-2 py-1 w-full mb-2"
        placeholder="https://.../feed.xml"
        required
      />
      <button
        type="submit"
        className="bg-amber-600 text-white px-4 py-2 rounded disabled:opacity-50"
        disabled={loading}
      >
        {loading ? "Importing..." : "Import Properties"}
      </button>
      {result && <div className="text-green-600 mt-2">{result}</div>}
      {error && <div className="text-red-600 mt-2">{error}</div>}
    </form>
  );
}
