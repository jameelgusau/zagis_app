
"use client";

import { useEffect, useState } from "react";
import { Search, Loader2, FileSearch, ChevronLeft, ChevronRight } from "lucide-react";
import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { handleApiError } from "@/services/apiHandler";
import { APIS } from "@/lib/config";

export interface SearchProperty {
    id: string;
    cofo_number: string;
    title_holder_name: string;
    area_sqm?: number;
    lga?: {
        id: string;
        name: string;
    };
    landuse?: {
        id: string;
        name?: string;
        landuse_name?: string;
    };
    purpose?: {
        id: string;
        name?: string;
        purpose_name?: string;
    };
}

interface Pagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

interface AssessmentPropertySearchProps {
    onSelect: (property: SearchProperty) => void;
}

export function AssessmentPropertySearch({ onSelect }: AssessmentPropertySearchProps) {
    const axiosPrivate = useAxiosPrivate();
    const { getFileSearch } = APIS
    const [search, setSearch] = useState("");
    const [properties, setProperties] = useState<SearchProperty[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState<Pagination>({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
    });

    useEffect(() => {
        const controller = new AbortController();

        const fetchProperties = async () => {
            if (!search.trim()) {
                setProperties([]);
                setPagination({
                    total: 0,
                    page: 1,
                    limit: 10,
                    totalPages: 0,
                });
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                const { path } = getFileSearch;
                const response = await axiosPrivate.get(path, {
                    params: {
                        search: search.trim(),
                        page,
                        limit: 10,
                    },
                    signal: controller.signal,
                });

                if (response.data.meta.status !== 200) {
                    throw new Error("Unable to retrieve properties");
                }

                setProperties(response.data.data ?? []);
                setPagination(response.data.pagination);
            } catch (error: any) {
                if (error.name !== "CanceledError" &&
                    error.code !== "ERR_CANCELED") {
                    handleApiError(error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        const timeout = setTimeout(fetchProperties, 400);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [search, page]);

    const handleSearch = (value: string) => {
        setSearch(value);
        setPage(1);
    };

    return (
        <div className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">
                    Select Property for Assessment
                </h2>
                <p className="text-sm text-muted-foreground">
                    Search for a property to view its ground-rent assessment history
                    or generate a new annual assessment.
                </p>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Enter COFO number or title holder name..."
                    className="pl-10"
                />

                {loading && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                )}
            </div>

            {!search.trim() && (
                <div className="rounded-lg border border-dashed p-8 text-center">
                    <FileSearch className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                    <p className="font-medium">Search for a property</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Enter a COFO number or title holder name to begin.
                    </p>
                </div>
            )}

            {search.trim() && !loading && properties.length === 0 && (
                <div className="rounded-lg border border-dashed p-8 text-center">
                    <p className="font-medium">No properties found</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Try another COFO number or title holder name.
                    </p>
                </div>
            )}

            {properties.length > 0 && (
                <>
                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50">
                                <tr className="text-left">
                                    <th className="p-3">COFO Number</th>
                                    <th className="p-3">Title Holder</th>
                                    <th className="p-3">LGA</th>
                                    <th className="p-3">Land Use</th>
                                    <th className="p-3">Purpose</th>
                                    <th className="p-3">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {properties.map((property) => (
                                    <tr key={property.id} className="border-t">
                                        <td className="p-3 font-medium">
                                            {property.cofo_number}
                                        </td>

                                        <td className="p-3">
                                            {property.title_holder_name}
                                        </td>

                                        <td className="p-3">
                                            {property.lga?.name ?? "N/A"}
                                        </td>

                                        <td className="p-3">
                                            {property.landuse?.landuse_name ??
                                                property.landuse?.name ?? "N/A"}
                                        </td>

                                        <td className="p-3">
                                            {property.purpose?.purpose_name ??
                                                property.purpose?.name ?? "N/A"}
                                        </td>

                                        <td className="p-3">
                                            <Button
                                                size="sm"
                                                onClick={() => onSelect(property)}
                                            >
                                                Select
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            {pagination.total} properties found
                        </p>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                disabled={page <= 1 || loading}
                                onClick={() => setPage((prev) => prev - 1)}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>

                            <span className="text-sm">
                                Page {pagination.page} of {pagination.totalPages}
                            </span>

                            <Button
                                variant="outline"
                                size="icon"
                                disabled={
                                    page >= pagination.totalPages || loading
                                }
                                onClick={() => setPage((prev) => prev + 1)}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
