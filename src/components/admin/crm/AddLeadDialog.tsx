import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddressAutocomplete } from "@/components/sell/AddressAutocomplete";
import { createManualLead } from "@/lib/crm.functions";
import { manualLeadSchema } from "@/lib/crm";
import { nextPhoneValue } from "@/lib/phone";
import { useCrm } from "./CrmProvider";
const initial = {
  address: "",
  city: "",
  state: "",
  postcode: "",
  first_name: "",
  last_name: "",
  phone: "",
  email: "",
  asking_price: "",
  arv: "",
  bedrooms: "",
  bathrooms: "",
  square_feet: "",
  timeline: "",
  condition: "",
  owner_notes: "",
};
export function AddLeadDialog() {
  const { addOpen, setAddOpen, refresh } = useCrm();
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const create = useServerFn(createManualLead);
  const navigate = useNavigate();
  const update = (key: keyof typeof initial, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = manualLeadSchema.safeParse({
      ...values,
      asking_price: values.asking_price ? Number(values.asking_price) : null,
      arv: values.arv ? Number(values.arv) : null,
      bedrooms: values.bedrooms ? Number(values.bedrooms) : null,
      bathrooms: values.bathrooms ? Number(values.bathrooms) : null,
      square_feet: values.square_feet ? Number(values.square_feet) : null,
      timeline: values.timeline || null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check Lead Details");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const lead = await create({ data: parsed.data });
      await refresh();
      setAddOpen(false);
      setValues(initial);
      toast.success("Lead Added");
      await navigate({
        to: "/admin/leads/$leadId",
        params: { leadId: lead.id },
        search: { test: lead.is_test ? 1 : 0 },
      });
    } catch {
      setError("Unable To Add Lead. Please Try Again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open={addOpen}
      onOpenChange={(open) => {
        setAddOpen(open);
        if (!open) setError("");
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Lead</DialogTitle>
          <DialogDescription>
            Add A Property And Seller Contact. No Messages Will Be Sent.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <div>
            <Label htmlFor="manual-address">Property Address *</Label>
            <AddressAutocomplete
              id="manual-address"
              value={values.address}
              onChange={(v) => update("address", v)}
              onSelect={(c) => {
                if (c)
                  setValues((v) => ({ ...v, city: c.city, state: c.state, postcode: c.postcode }));
              }}
              inputClassName="mt-1 h-9 w-full rounded-md border bg-card px-3"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(
              [
                ["city", "City"],
                ["state", "State"],
                ["postcode", "ZIP"],
                ["asking_price", "Asking Price"],
                ["arv", "ARV"],
                ["first_name", "Contact First Name *"],
                ["last_name", "Last Name"],
                ["phone", "Phone"],
                ["email", "Email"],
                ["bedrooms", "Beds"],
                ["bathrooms", "Baths"],
                ["square_feet", "Sq Ft"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={`manual-${key}`}>{label}</Label>
                <Input
                  id={`manual-${key}`}
                  className="mt-1 h-9"
                  value={values[key]}
                  type={
                    ["asking_price", "arv", "bedrooms", "bathrooms", "square_feet"].includes(key)
                      ? "number"
                      : key === "email"
                        ? "email"
                        : "text"
                  }
                  min={0}
                  onChange={(e) =>
                    update(
                      key,
                      key === "phone"
                        ? nextPhoneValue(values.phone, e.target.value, e.target.selectionStart)
                        : e.target.value,
                    )
                  }
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Timeline</Label>
              <Select
                value={values.timeline || "unset"}
                onValueChange={(v) => update("timeline", v === "unset" ? "" : v)}
              >
                <SelectTrigger className="mt-1 h-9" aria-label="Timeline">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unset">Not Provided</SelectItem>
                  <SelectItem value="asap">ASAP</SelectItem>
                  <SelectItem value="1_month">1 Month</SelectItem>
                  <SelectItem value="3_months">3 Months</SelectItem>
                  <SelectItem value="6_months">6 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="manual-condition">Condition</Label>
              <Input
                id="manual-condition"
                className="mt-1 h-9"
                value={values.condition}
                onChange={(e) => update("condition", e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="manual-notes">Notes</Label>
            <Textarea
              id="manual-notes"
              className="mt-1 min-h-14"
              value={values.owner_notes}
              onChange={(e) => update("owner_notes", e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-red">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Adding…" : "Add Lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
