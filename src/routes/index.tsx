import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Home, ArrowRight } from "lucide-react";

import { supabase } from "@/lib/supabase";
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

export const Route = createFileRoute("/")({
  component: InquiryPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().min(6, "Enter a valid phone number").max(30),
  property_type: z.string().min(1, "Select a property type"),
  budget_range: z.string().optional().nullable(),
  preferred_location: z.string().max(200).optional().nullable(),
  requirements: z.string().max(2000).optional().nullable(),
  urgency: z.string().optional().nullable(),
});

const propertyTypes = ["Apartment", "House", "Villa", "Commercial", "Land"];
const budgetRanges = [
  "Under $200k",
  "$200k – $500k",
  "$500k – $1M",
  "$1M – $2M",
  "$2M – $5M",
  "$5M+",
];
const urgencies = ["Immediate", "1-3 months", "3-6 months", "Just browsing"];

type FormState = {
  name: string;
  email: string;
  phone: string;
  property_type: string;
  budget_range: string;
  preferred_location: string;
  requirements: string;
  urgency: string;
};

const initialState: FormState = {
  name: "",
  email: "",
  phone: "",
  property_type: "",
  budget_range: "",
  preferred_location: "",
  requirements: "",
  urgency: "",
};

function InquiryPage() {
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = <K extends keyof FormState>(key: K, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof FormState, string>> = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as keyof FormState;
        if (!fieldErrors[k]) fieldErrors[k] = issue.message;
      }
      setErrors(fieldErrors);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("leads").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      property_type: parsed.data.property_type,
      budget_range: parsed.data.budget_range || null,
      preferred_location: parsed.data.preferred_location || null,
      requirements: parsed.data.requirements || null,
      urgency: parsed.data.urgency || null,
      status: "Warm",
    });
    setSubmitting(false);
    if (error) {
      console.error(error);
      toast.error("Something went wrong. Please try again.");
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Home className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div
                className="text-base font-semibold text-foreground"
                style={{ fontFamily: "Fraunces, serif" }}
              >
                PropertyLeads
              </div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Trusted Real Estate
              </div>
            </div>
          </div>
          <Link
            to="/dashboard"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Agent login →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        <AnimatePresence mode="wait">
          {!submitted ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <div className="mb-8 sm:mb-10">
                <motion.h1
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                  style={{ fontFamily: "Fraunces, serif" }}
                >
                  Find the property that fits your life.
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base"
                >
                  Tell us what you're looking for and a specialist agent will reach out within
                  one business day.
                </motion.p>
              </div>

              <motion.form
                onSubmit={onSubmit}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.35 }}
                className="rounded-2xl border border-border/70 bg-card p-5 shadow-[var(--shadow-soft)] sm:p-8"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Full name" error={errors.name} required>
                    <Input
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      placeholder="Jordan Rivera"
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Email" error={errors.email} required>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </Field>
                  <Field label="Phone" error={errors.phone} required>
                    <Input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      placeholder="+1 (555) 123 4567"
                      autoComplete="tel"
                    />
                  </Field>
                  <Field label="Property type" error={errors.property_type} required>
                    <Select
                      value={form.property_type}
                      onValueChange={(v) => update("property_type", v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose one" />
                      </SelectTrigger>
                      <SelectContent>
                        {propertyTypes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Budget range">
                    <Select
                      value={form.budget_range}
                      onValueChange={(v) => update("budget_range", v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select budget" />
                      </SelectTrigger>
                      <SelectContent>
                        {budgetRanges.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Preferred location">
                    <Input
                      value={form.preferred_location}
                      onChange={(e) => update("preferred_location", e.target.value)}
                      placeholder="Neighborhood, city, or region"
                    />
                  </Field>
                  <Field label="Timeline">
                    <Select value={form.urgency} onValueChange={(v) => update("urgency", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="When do you want to move?" />
                      </SelectTrigger>
                      <SelectContent>
                        {urgencies.map((u) => (
                          <SelectItem key={u} value={u}>
                            {u}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Requirements or message">
                      <Textarea
                        rows={4}
                        value={form.requirements}
                        onChange={(e) => update("requirements", e.target.value)}
                        placeholder="Bedrooms, must-haves, style preferences, financing questions…"
                      />
                    </Field>
                  </div>
                </div>

                <div className="mt-8 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    By submitting you agree to be contacted by a PropertyLeads agent.
                  </p>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-11 px-6 text-sm font-medium"
                  >
                    {submitting ? "Sending…" : "Submit inquiry"}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </motion.form>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="rounded-2xl border border-border/70 bg-card p-8 text-center shadow-[var(--shadow-elevated)] sm:p-14"
            >
              <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 200, damping: 15 }}
                className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary"
              >
                <CheckCircle2 className="h-8 w-8" />
              </motion.div>
              <h2
                className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
                style={{ fontFamily: "Fraunces, serif" }}
              >
                Thanks, {form.name.split(" ")[0] || "there"} — we've got it.
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
                A specialist will review your inquiry and reach out within one business day at{" "}
                <span className="font-medium text-foreground">{form.email}</span>.
              </p>
              <div className="mt-8">
                <Button
                  variant="outline"
                  onClick={() => {
                    setForm(initialState);
                    setSubmitted(false);
                  }}
                >
                  Submit another inquiry
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
