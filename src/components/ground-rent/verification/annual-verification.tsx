
"use client";

import { useState } from "react";

import {
    PropertySearch,
    SearchProperty,
} from "./property-search";

import { PropertyDetails } from "./property-details";

export function AnnualVerification() {
    const [selectedProperty, setSelectedProperty] =
        useState<SearchProperty | null>(null);

    return (
        <div className="space-y-6">
            {selectedProperty ? (
                <PropertyDetails
                    property={selectedProperty}
                    onBack={() => setSelectedProperty(null)}
                />
            ) : (
                <PropertySearch
                    title="Annual Ground Rent Verification"
                    description="Search for a property using its COFO number or title holder name."
                    onSelect={setSelectedProperty}
                />
            )}
        </div>
    );
}
