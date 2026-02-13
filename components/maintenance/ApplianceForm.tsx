"use client";

import { useState, FormEvent } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import type {
  Appliance,
  ApplianceCategory,
  ApplianceStatus,
} from "@/types/firestore";
import type { CreateApplianceInput } from "@/services/maintenance";

// ============================================
// Types
// ============================================

interface ApplianceFormData {
  name: string;
  category: ApplianceCategory;
  status: ApplianceStatus;
  brand: string;
  model: string;
  serialNumber: string;
  purchaseDate: string;
  purchasePrice: string;
  purchaseLocation: string;
  location: string;
  notes: string;
  expectedLifespan: string;
  tags: string;
}

interface FormErrors {
  name?: string;
  purchasePrice?: string;
  expectedLifespan?: string;
}

interface ApplianceFormProps {
  appliance?: Appliance | null;
  onSubmit: (data: Omit<CreateApplianceInput, "householdId">) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

// ============================================
// Options
// ============================================

const categoryOptions = [
  { value: "hvac", label: "HVAC" },
  { value: "kitchen", label: "Kitchen" },
  { value: "laundry", label: "Laundry" },
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "outdoor", label: "Outdoor" },
  { value: "safety", label: "Safety" },
  { value: "entertainment", label: "Entertainment" },
  { value: "other", label: "Other" },
];

const statusOptions = [
  { value: "operational", label: "Operational" },
  { value: "needs_repair", label: "Needs Repair" },
  { value: "out_of_service", label: "Out of Service" },
  { value: "retired", label: "Retired" },
];

// ============================================
// Helper Functions
// ============================================

function formatDateForInput(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "";
  const date = timestamp.toDate();
  return date.toISOString().split("T")[0];
}

function getDefaultFormData(): ApplianceFormData {
  return {
    name: "",
    category: "other",
    status: "operational",
    brand: "",
    model: "",
    serialNumber: "",
    purchaseDate: "",
    purchasePrice: "",
    purchaseLocation: "",
    location: "",
    notes: "",
    expectedLifespan: "",
    tags: "",
  };
}

function getFormDataFromAppliance(appliance: Appliance): ApplianceFormData {
  return {
    name: appliance.name,
    category: appliance.category,
    status: appliance.status,
    brand: appliance.brand || "",
    model: appliance.model || "",
    serialNumber: appliance.serialNumber || "",
    purchaseDate: formatDateForInput(appliance.purchaseDate),
    purchasePrice: appliance.purchasePrice?.toString() || "",
    purchaseLocation: appliance.purchaseLocation || "",
    location: appliance.location || "",
    notes: appliance.notes || "",
    expectedLifespan: appliance.expectedLifespan?.toString() || "",
    tags: appliance.tags.join(", "),
  };
}

// ============================================
// Component
// ============================================

export function ApplianceForm({
  appliance,
  onSubmit,
  onCancel,
  isLoading = false,
}: ApplianceFormProps) {
  const [formData, setFormData] = useState<ApplianceFormData>(
    appliance ? getFormDataFromAppliance(appliance) : getDefaultFormData()
  );
  const [errors, setErrors] = useState<FormErrors>({});

  // Form field handlers
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error when user types
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  // Validation
  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Appliance name is required";
    }

    if (formData.purchasePrice && isNaN(parseFloat(formData.purchasePrice))) {
      newErrors.purchasePrice = "Must be a valid number";
    }

    if (formData.expectedLifespan && isNaN(parseInt(formData.expectedLifespan))) {
      newErrors.expectedLifespan = "Must be a valid number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    const submitData: Omit<CreateApplianceInput, "householdId"> = {
      name: formData.name.trim(),
      category: formData.category,
      status: formData.status,
      brand: formData.brand.trim() || undefined,
      model: formData.model.trim() || undefined,
      serialNumber: formData.serialNumber.trim() || undefined,
      purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate) : undefined,
      purchasePrice: formData.purchasePrice ? parseFloat(formData.purchasePrice) : undefined,
      purchaseLocation: formData.purchaseLocation.trim() || undefined,
      location: formData.location.trim() || undefined,
      notes: formData.notes.trim() || undefined,
      expectedLifespan: formData.expectedLifespan
        ? parseInt(formData.expectedLifespan)
        : undefined,
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0),
    };

    await onSubmit(submitData);
  };

  const isEditing = !!appliance;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="border-b border-cream-200 pb-4">
        <h2 className="font-serif text-xl text-charcoal-900">
          {isEditing ? "Edit Appliance" : "Add New Appliance"}
        </h2>
        <p className="mt-1 text-sm text-charcoal-500">
          {isEditing
            ? "Update the details of your appliance"
            : "Track your home appliances, warranties, and service history"}
        </p>
      </div>

      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-charcoal-600">
          Basic Information
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Appliance Name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g., Samsung Refrigerator"
            error={errors.name}
            required
          />

          <Select
            label="Category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            options={categoryOptions}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            options={statusOptions}
          />

          <Input
            label="Location in Home"
            name="location"
            value={formData.location}
            onChange={handleChange}
            placeholder="e.g., Kitchen, Garage"
          />
        </div>
      </div>

      {/* Brand & Model */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-charcoal-600">
          Brand & Model
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Brand"
            name="brand"
            value={formData.brand}
            onChange={handleChange}
            placeholder="e.g., Samsung, LG"
          />

          <Input
            label="Model"
            name="model"
            value={formData.model}
            onChange={handleChange}
            placeholder="e.g., RF28R7551SR"
          />

          <Input
            label="Serial Number"
            name="serialNumber"
            value={formData.serialNumber}
            onChange={handleChange}
            placeholder="e.g., ABC123456789"
          />
        </div>
      </div>

      {/* Purchase Information */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-charcoal-600">
          Purchase Information
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Purchase Date"
            name="purchaseDate"
            type="date"
            value={formData.purchaseDate}
            onChange={handleChange}
          />

          <Input
            label="Purchase Price"
            name="purchasePrice"
            type="number"
            step="0.01"
            min="0"
            value={formData.purchasePrice}
            onChange={handleChange}
            placeholder="0.00"
            error={errors.purchasePrice}
          />

          <Input
            label="Purchase Location"
            name="purchaseLocation"
            value={formData.purchaseLocation}
            onChange={handleChange}
            placeholder="e.g., Best Buy, Home Depot"
          />
        </div>
      </div>

      {/* Additional Information */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-charcoal-600">
          Additional Information
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Expected Lifespan (years)"
            name="expectedLifespan"
            type="number"
            min="1"
            value={formData.expectedLifespan}
            onChange={handleChange}
            placeholder="e.g., 10"
            error={errors.expectedLifespan}
          />

          <Input
            label="Tags"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            placeholder="e.g., kitchen, stainless-steel"
          />
        </div>

        <Textarea
          label="Notes"
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Any additional notes about this appliance..."
          rows={3}
        />
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 border-t border-cream-200 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isLoading}>
          {isLoading
            ? isEditing
              ? "Updating..."
              : "Adding..."
            : isEditing
              ? "Update Appliance"
              : "Add Appliance"}
        </Button>
      </div>
    </form>
  );
}
