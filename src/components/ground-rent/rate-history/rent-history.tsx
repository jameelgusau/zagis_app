"use client";

import { useState } from "react";
import { PropertySearch } from "../verification/property-search";
import GroundRentHistory from "./ground-rent-history";
import type { SearchProperty } from "../verification/property-search";

export function RentHistory() {
    const [selectedProperty, setSelectedProperty] =
        useState<SearchProperty | null>(null);

    return selectedProperty ? (
        <GroundRentHistory
            fileId={selectedProperty.id}
            onBack={() => setSelectedProperty(null)}
        />
    ) : (
        <PropertySearch onSelect={setSelectedProperty}
            title="Property Ground Rent History"
            description="Search for a property to view its historical payments and verification records." />
    );
}