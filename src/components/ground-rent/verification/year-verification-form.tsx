
"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { handleApiError } from "@/services/apiHandler";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { APIS } from "@/lib/config";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface CoveredYear {
    rent_year: number;
    amount: string | number;
    verified: boolean;
}

interface HistoricalPayment {
    id: string;
    payment_reference: string;
    payment_date: string;
    amount: string | number;
    is_historical: boolean;
    receipt_date: string | null;
    receipt_notes: string | null;
    covered_years: CoveredYear[];
}

interface YearStatus {
    rent_year: number;
    status: "PAID" | "UNPAID" | "UNVERIFIED";
    notes: string | null;
    verified_by: string | null;
    verified_at: string | null;
}

interface HistoryResponse {
    file: {
        id: string;
        cofo_number: string;
        title_holder_name: string;
        commencement_date: string | null;
        expiry_date: string | null;
    };

    payments: HistoricalPayment[];
    year_statuses: YearStatus[];
}

interface Props {
    fileId: string;
    commencementDate: string;
}

export function YearVerificationForm({ fileId, commencementDate }: Props) {
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [rentYear, setRentYear] = useState("");
    const [status, setStatus] = useState<"PAID" | "UNPAID">("UNPAID");
    const [paymentId, setPaymentId] = useState("");
    const [notes, setNotes] = useState("");
    const axiosPrivate = useAxiosPrivate();
    const [loadError, setLoadError] = useState(false);
    const { verifyGroundRent, getGroundRentRateById } = APIS
    const [history, setHistory] = useState<HistoryResponse>({
        file: {
            id: fileId,
            cofo_number: "",
            title_holder_name: "",
            commencement_date: null,
            expiry_date: null,
        },
        payments: [],
        year_statuses: [],
    });

    const fetchHistory = async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            setLoadError(false);
            const { path }= getGroundRentRateById; 
            const response = await axiosPrivate.get(
                path({id:fileId}),
                signal ? { signal } : {}
            );

            setHistory(response.data.data);
        } catch (error: any) {
            if (
                error.name !== "CanceledError" &&
                error.code !== "ERR_CANCELED"
            ) {
                setLoadError(true);
                handleApiError(error);
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        const controller = new AbortController();

        fetchHistory(controller.signal);

        return () => controller.abort();
    }, [fileId]);


    const currentYear = new Date().getFullYear();

    const commencementDateObj = new Date(
        `${commencementDate}T00:00:00`
    );

    const commencementYear = commencementDateObj.getFullYear();

    const expectedYears =
        Number.isNaN(commencementDateObj.getTime()) ||
            commencementYear > currentYear
            ? []
            : Array.from(
                { length: currentYear - commencementYear + 1 },
                (_, index) => commencementYear + index
            );

    const verifiedYears = new Set(
        history.year_statuses
            .filter(
                (item) =>
                    (item.status === "PAID" || item.status === "UNPAID") &&
                    item.verified_at
            )
            .map((item) => item.rent_year)
    );

    const outstandingYears = expectedYears.filter(
        (year) => !verifiedYears.has(year)
    );
    const selectedYear = Number(rentYear);

    const existingStatus = history.year_statuses.find(
        (item) => item.rent_year === selectedYear
    );

    const isAlreadyVerified =
        !!existingStatus &&
        existingStatus.status !== "UNVERIFIED" &&
        !!existingStatus.verified_at;

    const eligiblePayments = useMemo(() => {
        if (!rentYear) return [];

        return history.payments.filter((payment) => {
            if (!payment.is_historical) return false;

            return payment.covered_years.some(
                (year) =>
                    year.rent_year === selectedYear &&
                    !year.verified
            );
        });
    }, [history.payments, selectedYear, rentYear]);

    const handleYearChange = (value: string) => {
        setRentYear(value);
        setPaymentId("");
    };

    const handleStatusChange = (value: string) => {
        const newStatus = value as "PAID" | "UNPAID";

        setStatus(newStatus);

        if (newStatus === "UNPAID") {
            setPaymentId("");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const currentYear = new Date().getFullYear();

        if (
            !Number.isInteger(selectedYear) ||
            selectedYear < 1900 ||
            selectedYear > currentYear
        ) {
            toast.error(`Enter a rent year between 1900 and ${currentYear}.`);
            return;
        }

        if (isAlreadyVerified) {
            toast.error("This rent year has already been verified.");
            return;
        }

        if (status === "PAID" && !paymentId) {
            toast.error("Please select a historical payment receipt.");
            return;
        }
        if (!expectedYears.includes(selectedYear)) {
            toast.error("This rent year is outside the property's expected rent years.");
            return;
        }

        if (!outstandingYears.includes(selectedYear)) {
            toast.error("This rent year has already been verified.");
            return;
        }
        try {
            setSubmitting(true);
            const { path: postVerifyGroundRent } = verifyGroundRent
            await axiosPrivate.post(postVerifyGroundRent, {
                fileId,
                rentYear: selectedYear,
                status,
                ...(status === "PAID" ? { paymentId } : {}),
                notes: notes.trim() || undefined,
            });

            toast.success(
                `Rent year ${selectedYear} verified successfully.`
            );

            setRentYear("");
            setStatus("UNPAID");
            setPaymentId("");
            setNotes("");

            const { path: getGroundRentRateByIdPath } = getGroundRentRateById
            const response = await axiosPrivate.get(
                getGroundRentRateByIdPath({id: fileId})
            );

            setHistory(response.data.data);
        } catch (error) {
            handleApiError(error);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center rounded-lg border p-8">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                <span className="text-sm text-muted-foreground">
                    Loading verification records...
                </span>
            </div>
        );
    }
    if (loadError) {
        return (
            <div className="rounded-lg border p-6 text-center">
                <p className="text-sm text-destructive">
                    Unable to load ground-rent verification records.
                </p>

                <Button
                    variant="outline"
                    className="mt-3"
                    onClick={() => fetchHistory()}
                >
                    Retry
                </Button>
            </div>
        );
    }

    const totalExpected = expectedYears.length;

    const totalVerified = expectedYears.filter(
        (year) => verifiedYears.has(year)
    ).length;

    const totalOutstanding = totalExpected - totalVerified;

    const verificationRecords = history.year_statuses
    .filter((year) => expectedYears.includes(year.rent_year))
    .sort((a, b) => b.rent_year - a.rent_year);

    return (
        <div className="space-y-5 rounded-lg border p-5">
            <div>
                <h3 className="text-lg font-semibold">
                    Annual Ground Rent Verification
                </h3>
                <p className="text-sm text-muted-foreground">
                    Verify the ground-rent payment status for a selected year.
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border p-4">
                    <p className="text-sm text-muted-foreground">
                        Total Expected Years
                    </p>
                    <p className="mt-2 text-2xl font-bold">
                        {totalExpected}
                    </p>
                </div>

                <div className="rounded-lg border p-4">
                    <p className="text-sm text-muted-foreground">
                        Verified Years
                    </p>
                    <p className="mt-2 text-2xl font-bold text-green-600">
                        {totalVerified}
                    </p>
                </div>

                <div className="rounded-lg border p-4">
                    <p className="text-sm text-muted-foreground">
                        Outstanding Verification
                    </p>
                    <p className="mt-2 text-2xl font-bold text-orange-600">
                        {totalOutstanding}
                    </p>
                </div>
            </div>
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                        Verification Progress
                    </span>
                    <span className="font-medium">
                        {totalExpected > 0
                            ? Math.round((totalVerified / totalExpected) * 100)
                            : 0}%
                    </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                        className="h-full rounded-full bg-green-600 transition-all"
                        style={{
                            width: `${totalExpected > 0
                                ? (totalVerified / totalExpected) * 100
                                : 0
                                }%`,
                        }}
                    />
                </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                    <Label>Rent Year</Label>

                    <Select
                        value={rentYear}
                        onValueChange={handleYearChange}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Select rent year" />
                        </SelectTrigger>

                        <SelectContent>
                            {outstandingYears.map((year) => (
                                <SelectItem key={year} value={String(year)}>
                                    {year}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {outstandingYears.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            All expected rent years have been verified.
                        </p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label>Payment Status</Label>

                    <Select
                        value={status}
                        onValueChange={handleStatusChange}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Select payment status" />
                        </SelectTrigger>

                        <SelectContent>
                            <SelectItem value="PAID">Paid</SelectItem>
                            <SelectItem value="UNPAID">Unpaid</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {isAlreadyVerified && (
                    <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                        Rent year {selectedYear} has already been verified as{" "}
                        <strong>{existingStatus.status}</strong>.
                        A separate authorized correction process is required.
                    </div>
                )}

                {status === "PAID" && (
                    <div className="space-y-2">
                        <Label>Historical Payment Receipt</Label>

                        <Select
                            value={paymentId}
                            onValueChange={setPaymentId}
                            disabled={!rentYear || eligiblePayments.length === 0}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select historical receipt" />
                            </SelectTrigger>

                            <SelectContent>
                                {eligiblePayments.map((payment) => (
                                    <SelectItem
                                        key={payment.id}
                                        value={payment.id}
                                    >
                                        {payment.payment_reference} —{" "}
                                        {payment.receipt_date ||
                                            payment.payment_date}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {rentYear && eligiblePayments.length === 0 && (
                            <p className="text-xs text-destructive">
                                No eligible historical receipt covers rent year{" "}
                                {selectedYear}.
                            </p>
                        )}
                    </div>
                )}

                <div className="space-y-2">
                    <Label>Verification Notes (Optional)</Label>

                    <Textarea
                        placeholder="Enter verification notes..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                    />
                </div>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        disabled={
                            submitting ||
                            !rentYear ||
                            !expectedYears.includes(selectedYear) ||
                            !outstandingYears.includes(selectedYear) ||
                            (status === "PAID" && !paymentId)
                        }
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Verifying...
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Verify Rent Year
                            </>
                        )}
                    </Button>
                </div>
            </form>

            <div className="space-y-3">
                <div>
                    <h3 className="text-lg font-semibold">
                        Verification Records
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        Previously verified ground-rent years for this property.
                    </p>
                </div>

                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                            <tr className="border-b text-left">
                                <th className="p-3">Rent Year</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Notes</th>
                                <th className="p-3">Verified At</th>
                            </tr>
                        </thead>

                        <tbody>
                            {verificationRecords.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="p-6 text-center text-muted-foreground"
                                    >
                                        No verification records found.
                                    </td>
                                </tr>
                            ) : (
                                verificationRecords.map((year) => (
                                    <tr
                                        key={year.rent_year}
                                        className="border-b last:border-0"
                                    >
                                        <td className="p-3 font-medium">
                                            {year.rent_year}
                                        </td>

                                        <td className="p-3">
                                            <Badge
                                                variant={
                                                    year.status === "PAID"
                                                        ? "default"
                                                        : year.status === "UNPAID"
                                                            ? "destructive"
                                                            : "secondary"
                                                }
                                            >
                                                {year.status}
                                            </Badge>
                                        </td>

                                        <td className="p-3">
                                            {year.notes || "—"}
                                        </td>

                                        <td className="p-3">
                                            {year.verified_at
                                                ? new Date(
                                                    year.verified_at
                                                ).toLocaleDateString("en-GB")
                                                : "—"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
