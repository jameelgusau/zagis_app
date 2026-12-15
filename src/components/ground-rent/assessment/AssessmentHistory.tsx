
"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  FileText,
  Wallet,
  CircleDollarSign,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { handleApiError } from "@/services/apiHandler";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AssessmentPayment {
  allocation_id: string;
  amount: string;
  payment?: {
    id: string;
    payment_reference: string;
    payment_date: string;
    amount: string;
    is_historical: boolean;
    receipt_date: string | null;
  } | null;
}

interface AssessmentItem {
  assessment_id: string;
  assessment_item_id: string;
  rent_year: number;
  payment_due_date: string;
  period_start: string;
  period_end: string;
  area_sqm: string;
  rate_per_sqm: string;
  assessed_amount: string;
  amount_paid: string;
  outstanding_amount: string;
  payment_status: "PAID" | "PARTIALLY_PAID" | "UNPAID";
  rate?: {
    id: string;
    rate_per_sqm: string;
    effective_from: string;
    effective_to: string | null;
  } | null;
  payments: AssessmentPayment[];
}

interface AssessmentHistoryResponse {
  property: {
    id: string;
    cofo_number: string;
    title_holder_name: string;
  };
  summary: {
    total_assessment_items: number;
    total_assessed: string;
    total_paid: string;
    total_outstanding: string;
  };
  assessments: AssessmentItem[];
}

interface AssessmentHistoryProps {
  fileId: string;
  onBack: () => void;
}

const formatCurrency = (value: string | number) =>
  `₦${Number(value).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : format(date, "dd MMM yyyy");
};

export default function AssessmentHistory({
  fileId,
  onBack,
}: AssessmentHistoryProps) {
  const axiosPrivate = useAxiosPrivate();

  const [history, setHistory] =
    useState<AssessmentHistoryResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHistory = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const response = await axiosPrivate.get(
          `/api/assessments/history/${fileId}`
        );

        if (response.data?.meta?.status !== 200) {
          throw new Error(
            response.data?.meta?.message ||
              "Unable to retrieve assessment history."
          );
        }

        setHistory(response.data.data);
      } catch (error) {
        handleApiError(error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [axiosPrivate, fileId]
  );

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  if (loading) {
    return (
      <div className="flex min-h-[250px] items-center justify-center">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        <span>Loading assessment history...</span>
      </div>
    );
  }

  if (!history) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Card>
          <CardContent className="flex flex-col items-center py-10 text-center">
            <AlertCircle className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">
              Unable to load assessment history.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => fetchHistory(true)}
              disabled={refreshing}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { property, summary, assessments } = history;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Button
          variant="outline"
          onClick={() => fetchHistory(true)}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Refresh
        </Button>
      </div>

      <div>
        <h2 className="text-xl font-semibold">
          Assessment History
        </h2>
        <p className="text-sm text-muted-foreground">
          {property.cofo_number} — {property.title_holder_name}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Assessment Years
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.total_assessment_items}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Assessed
            </CardTitle>
            <CircleDollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {formatCurrency(summary.total_assessed)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Paid
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {formatCurrency(summary.total_paid)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Outstanding
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {formatCurrency(summary.total_outstanding)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Annual Assessments</CardTitle>
        </CardHeader>

        <CardContent>
          {assessments.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <FileText className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">
                No assessments generated yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Assessment records for this property will appear here
                after generation.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3">Rent Year</th>
                    <th className="p-3">Area (sqm)</th>
                    <th className="p-3">Rate / sqm</th>
                    <th className="p-3">Assessed</th>
                    <th className="p-3">Paid</th>
                    <th className="p-3">Outstanding</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {assessments.map((item) => (
                    <tr
                      key={item.assessment_item_id}
                      className="border-b last:border-0"
                    >
                      <td className="p-3 font-medium">
                        {item.rent_year}
                      </td>
                      <td className="p-3">{item.area_sqm}</td>
                      <td className="p-3">
                        {formatCurrency(item.rate_per_sqm)}
                      </td>
                      <td className="p-3">
                        {formatCurrency(item.assessed_amount)}
                      </td>
                      <td className="p-3">
                        {formatCurrency(item.amount_paid)}
                      </td>
                      <td className="p-3">
                        {formatCurrency(item.outstanding_amount)}
                      </td>
                      <td className="p-3">
                        <Badge
                          variant={
                            item.payment_status === "PAID"
                              ? "default"
                              : item.payment_status === "PARTIALLY_PAID"
                                ? "secondary"
                                : "destructive"
                          }
                        >
                          {item.payment_status.replace("_", " ")}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {assessments.some((item) => item.payments.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Payment Allocations</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="p-3">Rent Year</th>
                    <th className="p-3">Payment Reference</th>
                    <th className="p-3">Payment Date</th>
                    <th className="p-3">Allocated Amount</th>
                    <th className="p-3">Type</th>
                  </tr>
                </thead>

                <tbody>
                  {assessments.flatMap((item) =>
                    item.payments.map((allocation) => (
                      <tr
                        key={allocation.allocation_id}
                        className="border-b last:border-0"
                      >
                        <td className="p-3">{item.rent_year}</td>
                        <td className="p-3">
                          {allocation.payment?.payment_reference ?? "—"}
                        </td>
                        <td className="p-3">
                          {formatDate(
                            allocation.payment?.payment_date
                          )}
                        </td>
                        <td className="p-3">
                          {formatCurrency(allocation.amount)}
                        </td>
                        <td className="p-3">
                          {allocation.payment?.is_historical
                            ? "Historical"
                            : "Regular"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
