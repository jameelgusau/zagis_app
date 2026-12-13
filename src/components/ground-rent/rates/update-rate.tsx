
"use client";

import { useEffect } from "react";
import { format } from "date-fns";
import { useForm, SubmitHandler, useWatch } from "react-hook-form";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { FormSelect } from "@/components/react-select";
import { FormDatePicker } from "@/components/calender/FormDatePicker";

import { useAxiosPrivate } from "@/hooks/useAxiosPrivate";
import { APIS } from "@/lib/config";
import { LanduseAndPurpose, Lgas } from "@/lib/types";
import { toast } from "sonner";
import { handleApiError } from "@/services/apiHandler";

import { GroundRentRate } from "./rate-table";

interface SelectData {
  value: string;
  label: string;
}

interface EditRateFormInput {
  lga: SelectData;
  landuse: SelectData;
  purpose: SelectData;
  rate_per_sqm: number;
  effective_from: string;
  effective_to: string | null;
}

interface EditRateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedRate: GroundRentRate | null;
  lgas: Lgas[];
  purposes: LanduseAndPurpose[];
  setRates: (rates: GroundRentRate[]) => void;
}

export function EditRateDialog({
  open,
  onOpenChange,
  selectedRate,
  lgas: lgasData,
  purposes: landusesAndPurposes,
  setRates,
}: EditRateDialogProps) {
  const axiosPrivate = useAxiosPrivate();
  const { updateGroundRentRate } = APIS
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    control,
    reset,
    setValue,
  } = useForm<EditRateFormInput>();

  const selectedLanduse = useWatch({
    control,
    name: "landuse",
  });

  const effectiveFrom = useWatch({
    control,
    name: "effective_from",
  });

  // Populate form whenever a rate is selected.
  useEffect(() => {
    if (!selectedRate || !open) return;

    const landuse = landusesAndPurposes.find((item) =>
      item.detailedLanduses.some(
        (purpose) => purpose.id === selectedRate.purpose_id
      )
    );

    const lga = lgasData.find(
      (item) => item.id === selectedRate.lga_id
    );

    const purpose = landuse?.detailedLanduses.find(
      (item) => item.id === selectedRate.purpose_id
    );

    console.log("Populating form with selected rate:", {
      landuse,
      lga,
      purpose,
      selectedRate,
    })
    reset({
      lga: lga
        ? { value: lga.id, label: lga.name }
        : undefined as any,

      landuse: landuse
        ? {
          value: landuse.id,
          label: landuse.landuse_name,
        }
        : undefined as any,

      purpose: purpose
        ? {
          value: purpose.id,
          label: purpose.purpose_name,
        }
        : undefined as any,

      rate_per_sqm: Number(selectedRate.rate_per_sqm),

      effective_from: selectedRate.effective_from,

      effective_to: selectedRate.effective_to ?? null,
    });
  }, [
    selectedRate,
    open,
    lgasData,
    landusesAndPurposes,
    reset,
  ]);

  const lgasOptions = lgasData.map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const landuseOptions = landusesAndPurposes.map((item) => ({
    value: item.id,
    label: item.landuse_name,
  }));

  const purposeOptions = landusesAndPurposes
    .flatMap((item) =>
      item.detailedLanduses
        .filter(
          (purpose) => purpose.landuse_id === selectedLanduse?.value
        )
        .map((purpose) => ({
          value: purpose.id,
          label: purpose.purpose_name,
        }))
    );

  const onSubmit: SubmitHandler<EditRateFormInput> = async (data) => {
    if (!selectedRate) return;

    const payload = {
      rate_id: selectedRate.id,
      lga_id: data.lga.value,
      purpose_id: data.purpose.value,
      rate_per_sqm: data.rate_per_sqm,
      effective_from: format(
        new Date(data.effective_from),
        "yyyy-MM-dd"
      ),
      effective_to: data.effective_to
        ? format(new Date(data.effective_to), "yyyy-MM-dd")
        : null,
    };

    try {
      const { path } = updateGroundRentRate;
      const response = await axiosPrivate.put(
        path,
        payload
      );

      if (response.data.meta.status !== 200) {
        throw new Error("Failed to update ground rent rate");
      }

      // Refresh the rates table.
      const { getLanduseAndPurpose } = APIS;

      const ratesResponse = await axiosPrivate.get(
        getLanduseAndPurpose.path
      );

      const rateData = ratesResponse.data.data ?? [];

      setRates(
        rateData.map((item: any) => ({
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

          // Preserve the IDs needed for subsequent editing.
          lga_id: item.lga_id,
          purpose_id: item.purpose_id,
          landuse_id: item.landuse_id,
        }))
      );

      toast.success(response.data.meta.message, {
        position: "top-right",
      });

      onOpenChange(false);
      reset();
    } catch (error) {
      handleApiError(error);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (!value) reset();
      }}
    >
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Ground Rent Rate</DialogTitle>
          <DialogDescription>
            Update the annual ground rent rate and its effective period.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <div className="relative flex-1">
            <FormSelect
              name="lga"
              control={control}
              label="Local Government Area"
              placeholder="Select a LGA"
              options={lgasOptions}
              rules={{ required: true }}
            />

            {errors.lga && (
              <em className="text-destructive text-xs">
                Select a LGA
              </em>
            )}
          </div>

          <div className="mt-3 flex w-full gap-2.5">
            <div className="relative flex-1">
              <FormSelect
                name="landuse"
                control={control}
                label="Land Use"
                placeholder="Select Land Use"
                options={landuseOptions}
                rules={{ required: true }}
              />
            </div>

            <div className="relative flex-1">
              <FormSelect
                name="purpose"
                control={control}
                label="Land Purpose"
                placeholder="Select Land Purpose"
                options={purposeOptions}
                rules={{ required: true }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Rate per square metre (₦)</Label>

            <Input
              className="form-input"
              type="number"
              min="0.01"
              step="0.0001"
              placeholder="e.g. 150.00"
              {...register("rate_per_sqm", {
                required: "Rate is required",
                valueAsNumber: true,
                min: {
                  value: 0.01,
                  message: "Rate must be greater than 0",
                },
              })}
            />

            {errors.rate_per_sqm && (
              <em className="text-destructive text-xs">
                {errors.rate_per_sqm.message}
              </em>
            )}
          </div>

          <div className="mt-3 flex w-full gap-2.5">
            <div className="w-full">
              <FormDatePicker
                name="effective_from"
                control={control}
                label="Effective From"
                fromYear={1900}
                toYear={new Date().getFullYear()}
                rules={{ required: "Select an effective date" }}
              />
            </div>

            <div className="w-full">
              <FormDatePicker
                name="effective_to"
                control={control}
                label="Effective To (Optional)"
                fromYear={1900}
                toYear={new Date().getFullYear() + 10}
                minDate={
                  effectiveFrom
                    ? new Date(effectiveFrom)
                    : undefined
                }
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                onClick={() => reset()}
              >
                Cancel
              </Button>
            </DialogClose>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Rate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
