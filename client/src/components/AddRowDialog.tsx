import React, { useState } from "react";
import axios from "axios";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { X as XIcon } from "lucide-react";
type Props = {
  // list of field labels to render (will be used as keys)
  fields?: string[];
  // next serial number (auto-filled for Sl.No)
  nextSlNo?: number;
  onSuccess?: () => void;
};

const defaultFields = ["Sl.No", "Title", "Author", "ISSN No."];

function sanitizeKey(k: string) {
  return k.replace(/\s+/g, "_").replace(/\./g, "_");
}

export default function AddRowDialog({
  fields = defaultFields,
  nextSlNo,
  onSuccess,
}: Props) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const f of fields) {
      if (f === "Sl.No" || f.toLowerCase().includes("sl")) {
        initial[f] = String(nextSlNo ?? "");
      } else {
        initial[f] = "";
      }
    }
    return initial;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openDialog = () => {
    // reset values and errors when opening
    const init: Record<string, string> = {};
    for (const f of fields) {
      init[f] =
        f === "Sl.No" || f.toLowerCase().includes("sl")
          ? String(nextSlNo ?? "")
          : "";
    }
    setValues(init);
    setErrors({});
    setGlobalError(null);
    setOpen(true);
  };

  const closeDialog = () => setOpen(false);

  const handleChange = (field: string, v: string) => {
    setValues((s) => ({ ...s, [field]: v }));
    setErrors((e) => ({ ...e, [field]: "" }));
    setGlobalError(null);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    let ok = true;
    for (const f of fields) {
      const v = (values[f] ?? "").trim();
      if (!v) {
        next[f] = "This field is required";
        ok = false;
      }
    }
    setErrors(next);
    return ok;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setGlobalError(null);

    // prepare sanitized payload: keys sanitized for safe accessorKey usage
    const payload: Record<string, string> = {};
    for (const f of fields) {
      const key = sanitizeKey(f);
      payload[key] = values[f];
    }

    try {
      await axios.post("http://localhost:8787/rows", { value: payload });
      // assume success status 200/201
      setSubmitting(false);
      setOpen(false);
      if (onSuccess) onSuccess();
      // show simple browser-level success notification
      try {
        window.alert("Row added successfully");
      } catch {}
    } catch (err: any) {
      setSubmitting(false);
      if (
        err?.response?.status === 400 &&
        err.response.data &&
        typeof err.response.data === "object"
      ) {
        const d = err.response.data;
        // handle duplicate entry message
        if (
          d.error &&
          typeof d.error === "string" &&
          d.error.includes("Duplicate")
        ) {
          setGlobalError(d.error);
          return;
        }
        // some backends return { message: 'Duplicate entry found' }
        if (
          d.message &&
          typeof d.message === "string" &&
          d.message.includes("Duplicate")
        ) {
          setGlobalError(d.message);
          return;
        }
        // fallback: show the response body
        setGlobalError(JSON.stringify(d));
        return;
      }
      setGlobalError(err?.message ?? "Failed to add row");
    }
  };

  return (
    <div>
      <Button
        onClick={openDialog}
        className="bg-emerald-600 text-white hover:bg-emerald-700 mr-2"
      >
        Add Record
      </Button>

      {open && (
        <>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="max-w-3xl">
              <div className="w-full max-h-[85vh] h-full flex flex-col">
                <DialogHeader className="flex items-start justify-between pb-4 border-b border-gray-200">
                  <div>
                    <DialogTitle className="text-2xl font-bold text-gray-900">
                      Add New Record
                    </DialogTitle>
                    <DialogDescription className="text-sm text-gray-600 mt-2">
                      Fill in the fields below to add a new record to your
                      sheet.
                    </DialogDescription>
                  </div>
                  {/* Close button in header */}
                  <DialogClose asChild>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center rounded-md p-2 text-sm text-muted-foreground hover:bg-gray-100 transition-colors"
                      aria-label="Close"
                    ></button>
                  </DialogClose>
                </DialogHeader>

                {globalError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <span className="text-red-600 font-medium text-sm">
                        ⚠️ Error:
                      </span>
                      <span className="text-sm text-red-700">
                        {globalError}
                      </span>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col flex-1 min-h-0 mt-4"
                >
                  <div className="flex-1 overflow-auto p-1 pb-6">
                    {/* pad-bottom to ensure last field isn't hidden behind footer */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {fields.map((f) => (
                        <div key={f} className="space-y-2">
                          <label className="block text-sm font-semibold text-gray-700">
                            {f}
                            {!(
                              f === "Sl.No" || f.toLowerCase().includes("sl")
                            ) && <span className="text-red-500 ml-1">*</span>}
                          </label>
                          <Input
                            value={values[f] ?? ""}
                            onChange={(e: any) =>
                              handleChange(f, e.target.value)
                            }
                            disabled={
                              f === "Sl.No" || f.toLowerCase().includes("sl")
                            }
                            className={`w-full h-10 text-sm ${
                              errors[f]
                                ? "border-red-500 focus:border-red-500"
                                : "border-gray-300"
                            } ${
                              f === "Sl.No" || f.toLowerCase().includes("sl")
                                ? "bg-gray-50 text-gray-500"
                                : ""
                            }`}
                            placeholder={`Enter ${f.toLowerCase()}`}
                            autoFocus={fields.indexOf(f) === 1} // Focus on first editable field
                          />
                          {errors[f] && (
                            <div className="flex items-center gap-1 text-xs text-red-600 mt-1">
                              <span>⚠️</span>
                              <span>{errors[f]}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <DialogFooter className="mt-4 pt-4 bg-white border-t border-gray-200 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={closeDialog}
                      disabled={submitting}
                      className="px-6 py-2 border-gray-300 hover:bg-gray-50"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="px-6 py-2 bg-emerald-600 text-white hover:bg-emerald-700"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <span className="flex items-center gap-2">
                          <span className="animate-spin">⏳</span>
                          Saving...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          ✓ Save Record
                        </span>
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
