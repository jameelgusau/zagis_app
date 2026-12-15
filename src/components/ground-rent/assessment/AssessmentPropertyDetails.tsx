
"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, FileText, AlertCircle } from "lucide-react";
import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { handleApiError } from "@/services/apiHandler";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SearchProperty } from "./AssessmentPropertySearch";

interface Grant {
  id: string;
  grant_type: "ORIGINAL" | "REGRANT";
  commencement_date: string;
  expiry_date: string | null;
}

interface PropertyDetailsData extends SearchProperty {
  area_sqm: number;
  landuse?: {
    id: string;
    landuse_name: string;
  };
  purpose?: {
    id: string;
    purpose_name: string;
    lease_years: number;
  };
  lga?: {
    id: string;
    name: string;
  };
  grants: Grant[];
  areaHistory: {
    area_sqm: string;
    effective_from: string;
    effective_to: string | null;
  }[];
  purposeHistory: {
    effective_from: string;
    effective_to: string | null;
    purpose?: {
      purpose_name: string;
      lease_years: number;
    };
  }[];
}

interface AssessmentPropertyDetailsProps {
  property: SearchProperty;
  onBack: () => void;
  onGenerate: (property: PropertyDetailsData) => void;
}

const formatDate = (value?: string | null) => {
  if (!value) return "N/A";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? "N/A"
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const getCurrentArea = (data: PropertyDetailsData) => {
  const histories = [...(data.areaHistory ?? [])].sort(
    (a, b) =>
      new Date(b.effective_from).getTime() -
      new Date(a.effective_from).getTime()
  );

  return histories[0]?.area_sqm ?? data.area_sqm;
};

const getCurrentPurpose = (data: PropertyDetailsData) => {
  const histories = [...(data.purposeHistory ?? [])].sort(
    (a, b) =>
      new Date(b.effective_from).getTime() -
      new Date(a.effective_from).getTime()
  );

  return histories[0]?.purpose ?? data.purpose;
};

export function AssessmentPropertyDetails({
  property,
  onBack,
  onGenerate,
}: AssessmentPropertyDetailsProps) {
  const axiosPrivate = useAxiosPrivate();

  const [details, setDetails] =
    useState<PropertyDetailsData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axiosPrivate.get(
          `/api/files/${property.id}/details`,
          { signal: controller.signal }
        );

        if (response.data.meta?.status !== 200) {
          throw new Error("Unable to retrieve property details.");
        }

        setDetails(response.data.data);
      } catch (error: any) {
        if (
          error.name !== "CanceledError" &&
          error.code !== "ERR_CANCELED"
        ) {
          setError(
            error.response?.data?.message ??
              "Unable to load property details."
          );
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
      <div className="flex min-h-48 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">
          Loading property details...
        </span>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to search
        </Button>

        <div className="rounded-lg border border-destructive/30 p-6 text-center">
          <AlertCircle className="mx-auto mb-2 h-8 w-8 text-destructive" />
          <p className="font-medium">
            {error || "Property details not found."}
          </p>
        </div>
      </div>
    );
  }

  const originalGrant = (details.grants ?? []).find(
    (grant) => grant.grant_type === "ORIGINAL"
  );

  const currentArea = getCurrentArea(details);
  const currentPurpose = getCurrentPurpose(details);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            Property Assessment Details
          </h2>
          <p className="text-sm text-muted-foreground">
            Review property information before generating an assessment.
          </p>
        </div>

        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to search
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Property Information
          </CardTitle>
        </CardHeader>

        <CardContent>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">
                COFO Number
              </p>
              <p className="font-medium">{details.cofo_number}</p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Title Holder
              </p>
              <p className="font-medium">
                {details.title_holder_name}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">LGA</p>
              <p className="font-medium">
                {details.lga?.name ?? "N/A"}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Land Use</p>
              <p className="font-medium">
                {details.landuse?.landuse_name ?? "N/A"}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Purpose</p>
              <p className="font-medium">
                {currentPurpose?.purpose_name ?? "N/A"}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Lease Duration
              </p>
              <p className="font-medium">
                {currentPurpose?.lease_years
                  ? `${currentPurpose.lease_years} years`
                  : "N/A"}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Property Area
              </p>
              <p className="font-medium">
                {currentArea
                  ? `${Number(currentArea).toLocaleString()} sqm`
                  : "N/A"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Original Grant Information</CardTitle>
        </CardHeader>

        <CardContent>
          {originalGrant ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">
                  Grant Type
                </p>
                <p className="font-medium">Original Grant</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  Commencement Date
                </p>
                <p className="font-medium">
                  {formatDate(originalGrant.commencement_date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  Expiry Date
                </p>
                <p className="font-medium">
                  {formatDate(originalGrant.expiry_date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">
                  First Rent Year
                </p>
                <p className="font-medium">
                  {originalGrant.commencement_date.slice(0, 4)}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-destructive/30 p-4">
              <p className="font-medium text-destructive">
                Original grant missing
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                An original grant is required before generating
                ground-rent assessments.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          disabled={!originalGrant}
          onClick={() => onGenerate(details)}
        >
          Generate Assessment
        </Button>
      </div>
    </div>
  );
}
