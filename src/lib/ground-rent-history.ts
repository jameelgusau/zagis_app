
export interface GroundRentHistoryResponse {
  file: {
    id: string;
    cofo_number: string;
    title_holder_name: string;
  };

  payments: {
    id: string;
    payment_reference: string;
    payment_date: string;
    amount: string | number;
    is_historical: boolean;
    receipt_date: string | null;
    receipt_notes: string | null;
    covered_years: {
      rent_year: number;
      amount: string | number;
      verified: boolean;
    }[];
  }[];

  year_statuses: {
    rent_year: number;
    status: "PAID" | "UNPAID" | "UNVERIFIED";
    notes: string | null;
    verified_by: string | null;
    verified_at: string | null;
  }[];
}
