import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";
import { Photo } from "@/components/marketing/photo";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description:
    "Why Sentinel exists, how it is built, and the principles behind its numbers.",
};

const principles = [
  {
    title: "Definitions that do not move",
    text: "Uptime is successful checks over all checks. Average response time uses successful checks only. A figure means the same thing on every page.",
  },
  {
    title: "Honest timelines",
    text: "An incident starts at the first failed check of the streak that caused it, and resolves at the first success of the recovery, so durations are not shortened by the threshold you chose.",
  },
  {
    title: "Careful by default",
    text: "A monitoring service makes requests on your behalf. Sentinel only reaches public addresses, re-checks every redirect, and isolates each account's data in the database itself.",
  },
];

const stack = [
  "Next.js and React for the web application",
  "PostgreSQL with row-level security for storage and isolation",
  "A separate worker process that runs the checks, with database-backed leases so several workers never repeat a check",
  "Rate limiting on sign-in and on every write",
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        title="Monitoring that tells you what happened, and when."
        description="Sentinel started from a simple frustration: most uptime tools report a status, and few explain how the number was reached. Sentinel keeps the checks, the incidents and the definitions in plain view."
      />

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center md:gap-16">
        <Photo src="/images/workers-working-on-table.webp" />
        <div>
          <h2 className="text-xl font-semibold">What Sentinel does</h2>
          <p className="mt-3 text-fg-muted">
            It sends HTTP requests to your endpoints on a schedule between one
            minute and one day, records every result, and opens an incident when
            the failures reach the threshold you set. History is kept for 90
            days, with custom ranges from one hour to 90 days.
          </p>
          <p className="mt-3 text-fg-muted">
            Monitors can be grouped into projects, and every list puts the
            problems first.
          </p>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-xl font-semibold">Principles</h2>
          <div className="mt-8 divide-y divide-border border-y border-border">
            {principles.map((item) => (
              <div
                key={item.title}
                className="grid gap-2 py-6 md:grid-cols-[1fr_2fr] md:gap-16"
              >
                <h3 className="font-medium">{item.title}</h3>
                <p className="text-fg-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 sm:px-6 md:grid-cols-2 md:items-center md:gap-16">
        <div className="md:order-2">
          <Photo src="/images/laptop-on-desk.webp" />
        </div>
        <div className="md:order-1">
          <h2 className="text-xl font-semibold">How it is built</h2>
          <ul className="mt-4 space-y-2 text-fg-muted">
            {stack.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/docs"
              className={buttonStyles({ variant: "secondary" })}
            >
              Read the documentation
            </Link>
            <Link
              href="/contact"
              className={buttonStyles({ variant: "quiet" })}
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
