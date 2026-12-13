
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { useForm, SubmitHandler, useWatch } from "react-hook-form";
import { APIS } from '@/lib/config';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from 'sonner';
import { Label } from "@/components/ui/label";
import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { LanduseAndPurpose, Lga, Lgas } from "@/lib/types";
import { FormSelect } from "@/components/react-select";
import { FormDatePicker } from "@/components/calender/FormDatePicker";
import { handleApiError } from "@/services/apiHandler";
import { GroundRentRate } from "./rate-table";

export interface ZoneOption {
  id: string;
  name: string;
}

export interface PurposeOption {
  id: string;
  name: string;
}

export interface GroundRentRatePayload {
  lga_id: string;
  purpose_id: string;
  rate_per_sqm: number;
  effective_from: string;
  effective_to: string | null;
}

interface RateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lgas: Lgas[];
  setRates: (rates: GroundRentRate[]) => void;
  purposes: LanduseAndPurpose[];
  onSubmit: (values: GroundRentRatePayload) => Promise<void>;
}

type SelectData = {
  value: string;
  label: string;
}

interface NewUserFormInput {
  lga: SelectData;
  purpose: SelectData;
  landuse: SelectData;
  rate_per_sqm: number;
  effective_from: string;
  effective_to: string | null;
}

export function RateFormDialog({
  open,
  onOpenChange,
  lgas: lgasData,
  purposes: landusesAndPurposes,
  setRates,
}: RateFormDialogProps) {
  const [rate, setRate] = useState("");
  const axiosPrivate = useAxiosPrivate();

  const {
    register,
    formState: { errors, isSubmitting },
    handleSubmit,
    control,
    reset
  } = useForm<NewUserFormInput>();

  const selectedLga = useWatch({
    control,
    name: "landuse",
  });

  const effectiveFrom = useWatch({
    control,
    name: "effective_from",
  });

  const landuses = (landusesAndPurposes || []).map((item: LanduseAndPurpose) => ({
    value: item.id,
    label: item.landuse_name,
  }))

  const lgasDataSelect = (lgasData || []).map((item: Lgas) => ({
    value: item.id,
    label: item.name,
  }))

  const purposes = (landusesAndPurposes || [])
    .flatMap((item) =>
      item.detailedLanduses
        .filter(
          (purpose) => purpose.landuse_id === selectedLga?.value
        )
        .map((purpose) => ({
          value: purpose.id,
          label: purpose.purpose_name,
        }))
    );

  const onSubmit: SubmitHandler<NewUserFormInput> = async (data) => {
    const { addGroundrentRate: { path }, getLanduseAndPurpose } = APIS;
    const newData = {
      lga_id: data.lga.value,
      purpose_id: data.purpose.value,
      rate_per_sqm: data.rate_per_sqm,
      effective_from: format(data.effective_from, "yyyy-MM-dd"),
      effective_to: data.effective_to
        ? format(data.effective_to, "yyyy-MM-dd")
        : null,
    }

    console.log("Submitting new ground rent rate:", newData);
    try {
      const response = await axiosPrivate.post(
        path,
        newData,

      );
      if (response.data.meta.status !== 200) throw "Fail to add File";
      const { message } = response.data.meta;
      const users = await axiosPrivate.get(getLanduseAndPurpose.path)
      const rateData = users.data.data ?? [];
      setRates(rateData.map((item: any) => ({
        id: item.id,
        lga:
          item.lga?.name ??
          item.lga_name ??
          item.lga ??
          "N/A",
        zone:
          item.zone?.name ??
          item.zone_name ??
          item.zone ??
          "N/A",
        purpose:
          item.purpose?.name ??
          item.purpose_name ??
          item.purpose ??
          "N/A",
        rate_per_sqm: Number(item.rate_per_sqm),
        effective_from: item.effective_from,
        effective_to: item.effective_to,
      })));
      toast.success(message, { position: "top-right" })
      onOpenChange(false)
      reset()
    } catch (err) {
      handleApiError(err);
    }
  }
  return (
    <Dialog
      open={open} onOpenChange={onOpenChange}
    >
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Ground Rent Rate</DialogTitle>
          <DialogDescription>
            Configure the annual ground rent rate for a zone and property purpose.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="relative flex-1">
            <FormSelect
              name="lga"
              control={control}
              label="Local Government Area"
              placeholder="Select a LGA"
              options={lgasDataSelect}
              rules={{ required: true }}
            />
            {errors.lga && (
              <em className="inline-block absolute bottom-[-19.5px] left-2.5 text-destructive italic text-[0.7em]">Select a LGA</em>
            )}
          </div>
          <div className="mt-3 w-full flex gap-2.5">
            <div className="relative flex-1">
              <FormSelect
                name="landuse"
                control={control}
                label="Land Use"
                placeholder="Select Land Use"
                options={landuses}
                rules={{ required: true }}
              />
              {errors.landuse && (
                <em className="inline-block absolute bottom-[-19.5px] left-2.5 text-destructive italic text-[0.7em]">Select a Land Use</em>
              )}
            </div>
            <div className="relative flex-1">
              <FormSelect
                name="purpose"
                control={control}
                label="Land Purpose"
                placeholder="Select Land Purpose"
                options={purposes}
                rules={{ required: true }}
              />
              {errors.purpose && (
                <em className="inline-block absolute bottom-[-19.5px] left-2.5 text-destructive italic text-[0.7em]">Select a Purpose</em>
              )}
            </div>
          </div>
          <div className="relative space-y-2">
            <Label>Rate per square metre (₦)</Label>
            <Input
              className="form-input"
              placeholder="e.g. 150.00"
              type="number"
              min="0.01"
              step="0.01"
              {...register("rate_per_sqm", {
                required: "Rate per square metre is required",
                valueAsNumber: true,
                min: {
                  value: 0.01,
                  message: "Rate must be greater than 0",
                },
              })}
            />

            {errors.rate_per_sqm && (
              <em className="block text-destructive italic text-xs">
                {errors.rate_per_sqm.message}
              </em>
            )}
          </div>
          <div className="mt-3 w-full flex gap-2.5">
            <div className="relative w-full">
              <FormDatePicker
                name="effective_from"
                control={control}
                label="Effective From"
                fromYear={1900}
                toYear={new Date().getFullYear()}
                rules={{ required: "Select an effective date" }}
              />
            </div>

            <div className="relative w-full">
              <FormDatePicker
                name="effective_to"
                control={control}
                label="Effective To (Optional)"
                fromYear={1900}
                toYear={new Date().getFullYear() + 10}
                minDate={
                  effectiveFrom ? new Date(effectiveFrom) : undefined
                }
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" onClick={() => reset()}>Cancel</Button>
            </DialogClose>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Rate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
