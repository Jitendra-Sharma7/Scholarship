"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";

import { seedDefaultIntakesAction } from "@/app/actions/intake-actions";

/**
 * Seeds the default intake periods on demand.
 *
 * A client component so the action result can surface a toast and refresh the
 * list; the previous inline arrow-function form action was not a serialisable
 * server action and crashed the page with a 500.
 */
export function SeedIntakesButton() {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await seedDefaultIntakesAction();
          if (result?.error) {
            toast.error(result.error);
            return;
          }
          toast.success(result?.success ?? "Default intakes seeded");
          router.refresh();
        })
      }
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      Seed Defaults
    </button>
  );
}