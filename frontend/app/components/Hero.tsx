import config from "@/app/lib/config";

export default function Hero() {
  return (
    <section className="px-4 pt-20 pb-8 text-center">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          AI-Powered Data Import
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
          Import your leads.{" "}
          <span className="text-emerald-600 dark:text-emerald-400">
            Let AI do the rest.
          </span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {config.app.description} Upload a CSV, preview your data, and let our
          AI transform it into structured CRM records — automatically.
        </p>
      </div>
    </section>
  );
}
