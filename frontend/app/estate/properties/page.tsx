// Estate Properties Page with PrivateProperty Import
import React from "react";
import PropertyImportForm from "./PropertyImportForm";

export default function PropertiesPage() {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Estate Properties</h1>
      <PropertyImportForm />
      {/* TODO: Add property listing table/grid here */}
      <div className="mt-8 text-gray-500">Property listing coming soon...</div>
    </div>
  );
}
