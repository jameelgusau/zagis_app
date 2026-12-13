
"use client";

import { useEffect, useState } from "react";
import { Loader2, MapPin, User, FileText, Ruler } from "lucide-react";
import { YearVerificationForm } from "./year-verification-form";
import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { Button } from "@/components/ui/button";
import { handleApiError } from "@/services/apiHandler";
import { SearchProperty } from "./property-search";
import { APIS } from "@/lib/config";

interface PropertyDetailsProps {
    property: SearchProperty;
    onBack: () => void;
}

export function PropertyDetails({
    property,
    onBack,
}: PropertyDetailsProps) {
    const axiosPrivate = useAxiosPrivate();
    const { getFilePropertyByIdDetail } = APIS;
    const [details, setDetails] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const fetchDetails = async () => {
            try {
                setLoading(true);
                const { path } = getFilePropertyByIdDetail;
                const response = await axiosPrivate.get(
                    path({id: property.id}),
                    { signal: controller.signal }
                );

                if (response.data.meta.status !== 200) {
                    throw new Error("Unable to retrieve property details");
                }

                setDetails(response.data.data);
            } catch (error: any) {
                if (
                    error.name !== "CanceledError" &&
                    error.code !== "ERR_CANCELED"
                ) {
                    handleApiError(error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchDetails();

        return () => controller.abort();
    }, [property.id]);



    if (loading) {
        return (
            <div className="flex items-center justify-center rounded-lg border p-10">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                <span className="text-sm text-muted-foreground">
                    Loading property details...
                </span>
            </div>
        );
    }

    if (!details) return null;

    const originalGrant = details.grants?.find(
        (grant: any) => grant.grant_type === "ORIGINAL"
    );

    const DetailItem = ({
        label,
        value,
    }: {
        label: string;
        value?: string | number | null;
    }) => (
        <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-sm font-medium">{value || "N/A"}</p>
        </div>
    );

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold">
                        Property Details
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        Complete information about the selected property.
                    </p>
                </div>

                <div className="flex justify-between">
                    <Button variant="outline" onClick={onBack}>
                        Back
                    </Button>
                </div>
            </div>

            <div className="rounded-lg border">
                <div className="border-b bg-muted/30 p-4">
                    <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-primary" />
                        <h4 className="font-semibold">
                            {details.cofo_number}
                        </h4>
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                        {details.title_holder_name}
                    </p>
                </div>

                <div className="grid gap-5 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailItem
                        label="COFO Number"
                        value={details.cofo_number}
                    />

                    <DetailItem
                        label="Title Holder"
                        value={details.title_holder_name}
                    />

                    <DetailItem
                        label="LGA"
                        value={details.LGA?.name ?? details.lga?.name}
                    />

                    <DetailItem
                        label="Land Use"
                        value={
                            details.Landuse?.landuse_name ??
                            details.landuse?.landuse_name
                        }
                    />

                    <DetailItem
                        label="Purpose"
                        value={
                            details.Purpose?.purpose_name ??
                            details.purpose?.purpose_name
                        }
                    />

                    <DetailItem
                        label="Area (sqm)"
                        value={
                            details.area_sqm
                                ? Number(details.area_sqm).toLocaleString()
                                : "N/A"
                        }
                    />

                    <DetailItem
                        label="Created By"
                        value={details.creator?.full_name}
                    />

                    <DetailItem
                        label="Phone Number"
                        value={details.phone}
                    />

                    <DetailItem
                        label="Email"
                        value={details.email}
                    />
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <h4 className="font-semibold text-sm">
                            Property Records
                        </h4>
                    </div>

                    <p className="text-2xl font-semibold">
                        {details.Records?.length ?? details.Records?.length ?? 0}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        Registered records
                    </p>
                </div>

                <div className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <Ruler className="h-4 w-4 text-primary" />
                        <h4 className="font-semibold text-sm">
                            Area History
                        </h4>
                    </div>

                    <p className="text-2xl font-semibold">
                        {details.areaHistory?.length ?? 0}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        Recorded area changes
                    </p>
                </div>
            </div>
            {originalGrant ? (
                <YearVerificationForm
                    fileId={property.id}
                    commencementDate={originalGrant.commencement_date}
                />
            ) : (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                    Original grant record is missing for this property. Please correct the
                    property records before proceeding with verification.
                </div>
            )}
        </div>
    );
}
