
"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Loader2,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { APIS } from "@/lib/config";
import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { handleApiError } from "@/services/apiHandler";
import { GroundRentHistoryResponse } from "@/lib/ground-rent-history";

interface Props {
  fileId: string;
  onBack: () => void;

}

export default function GroundRentHistory({
  fileId,
  onBack,
}: Props) {
  const axiosPrivate = useAxiosPrivate();
  const { getGroundRentRateById } = APIS
  const [history, setHistory] =
    useState<GroundRentHistoryResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const { path } = getGroundRentRateById
      const response = await axiosPrivate.get(
        path({ id: fileId })
      );

      setHistory(response.data.data);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [fileId]);

  const sortedPayments = [...history?.payments ?? []].sort(
    (a, b) =>
      new Date(b.payment_date).getTime() -
      new Date(a.payment_date).getTime()
  );

  const sortedYearStatuses = [...history?.year_statuses ?? []].sort(
    (a, b) => b.rent_year - a.rent_year
  );

  const formatAmount = (amount: string | number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
    }).format(Number(amount) / 100);
  };

  const formatDate = (date: string | null) => {
    if (!date) return "—";

    return format(new Date(date), "dd MMM yyyy");
  };

  const historicalPayments = history?.payments.filter(
    (payment) => payment.is_historical
  ) ?? [];

  const verifiedYears = history?.year_statuses.filter(
    (year) =>
      (year.status === "PAID" || year.status === "UNPAID") &&
      year.verified_at
  ) ?? [];

  const pendingYears = history?.year_statuses.filter(
    (year) =>
      year.status === "UNVERIFIED" || !year.verified_at
  ) ?? [];

  const totalHistoricalPayments = historicalPayments.length;
  const totalVerifiedYears = verifiedYears.length;
  const totalPendingYears = pendingYears.length;

  const totalHistoricalAmount = historicalPayments.reduce(
    (total, payment) => total + Number(payment.amount),
    0
  );


  const statusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return <Badge className="bg-green-100 text-green-700">Paid</Badge>;

      case "UNPAID":
        return <Badge variant="destructive">Unpaid</Badge>;

      default:
        return <Badge variant="secondary">Unverified</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading ground-rent history...
      </div>
    );
  }

  if (!history) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <p className="text-sm text-muted-foreground">
          Unable to retrieve ground-rent history.
        </p>
        <Button onClick={fetchHistory}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">
            Ground Rent History
          </h2>
          <p className="text-sm text-muted-foreground">
            Payment and annual verification records
          </p>
        </div>

        <Button variant="outline" onClick={onBack}>
          Back to Property
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Property Information</CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-muted-foreground">
              COFO Number
            </p>
            <p className="font-medium">
              {history.file.cofo_number}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Title Holder
            </p>
            <p className="font-medium">
              {history.file.title_holder_name}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Payment History ({sortedPayments.length})
          </CardTitle>
        </CardHeader>

        <CardContent>
          {history.payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No payment records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-3">Payment Reference</th>
                    <th className="p-3">Payment Date</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Covered Years</th>
                    <th className="p-3">Receipt Verification</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedPayments.map((payment) => (
                    <tr key={payment.id} className="border-b">
                      <td className="p-3 font-medium">
                        {payment.payment_reference}
                      </td>

                      <td className="p-3">
                        {formatDate(payment.payment_date)}
                      </td>

                      <td className="p-3">
                        {formatAmount(payment.amount)}
                      </td>

                      <td className="p-3">
                        {payment.is_historical ? (
                          <Badge variant="secondary">
                            Historical
                          </Badge>
                        ) : (
                          <Badge variant="outline">
                            Current
                          </Badge>
                        )}
                      </td>

                      <td className="p-3">
                        {payment.covered_years.length > 0
                          ? payment.covered_years
                            .map((year) => year.rent_year)
                            .join(", ")
                          : "—"}
                      </td>

                      <td className="p-3">
                        {payment.covered_years.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {payment.covered_years.map((year) => (
                              <Badge
                                key={year.rent_year}
                                variant={
                                  year.verified
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {year.rent_year}:{" "}
                                {year.verified ? "Verified" : "Pending"}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Historical Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {totalHistoricalPayments}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Verified Years
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">
              {totalVerifiedYears}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Verification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-orange-600">
              {totalPendingYears}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Historical Amount Paid
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatAmount(totalHistoricalAmount)}
            </p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            Annual Verification ({sortedYearStatuses.length})
          </CardTitle>
        </CardHeader>

        <CardContent>
          {history.year_statuses.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No annual verification records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-3">Rent Year</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Notes</th>
                    <th className="p-3">Verified At</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedYearStatuses.map((year) => (
                    <tr key={year.rent_year} className="border-b">
                      <td className="p-3 font-medium">
                        {year.rent_year}
                      </td>

                      <td className="p-3">
                        {statusBadge(year.status)}
                      </td>

                      <td className="p-3">
                        {year.notes || "—"}
                      </td>

                      <td className="p-3">
                        {formatDate(year.verified_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
