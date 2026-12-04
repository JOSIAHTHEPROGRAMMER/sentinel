import { Check } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: { absolute: "Sentinel | API and endpoint monitoring" },
  description:
    "Sentinel checks your HTTP endpoints on a schedule, opens an incident when they fail, and keeps response-time and uptime history.",
  openGraph: {
    title: "Sentinel | API and endpoint monitoring",
    description:
      "Know when your endpoints fail, and when they recover. Scheduled checks, incident tracking and response-time history.",
    type: "website",
  },
};

const timeline = [
  {
    title: "A check fails",
    text: "Sentinel requests your endpoint and records the status, HTTP code and response time.",
  },
  {
    title: "Your threshold is reached",
    text: "After the number of failures in a row that you chose, an incident opens.",
  },
  {
    title: "The incident is dated correctly",
    text: "Its start time is the first failed check, not the moment the threshold was met.",
  },
  {
    title: "Checks succeed again",
    text: "After the successes you chose, the incident resolves at the first success.",
  },
];

// Always dark with white text, so it reads over any photo in either theme
const glass =
  "rounded-panel border border-white/20 bg-black/35 shadow-[0_8px_32px_rgb(0_0_0/0.35)] backdrop-blur-xl";

function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-sm text-fg">
          <Check
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-success"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-6 border-t border-border py-12 md:grid-cols-[1fr_1.2fr] md:gap-16">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 max-w-md text-fg-muted">{description}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-border">
        <Image
          src="/images/blue-sky-buildings-2.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-black/55 via-black/25 to-black/10"
        />

        <div className="relative mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 md:py-28 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div className={`${glass} p-8 text-white md:p-10`}>
            <h1 className="max-w-xl text-4xl font-semibold tracking-tight md:text-5xl">
              Know when your endpoints fail, and when they recover.
            </h1>
            <p className="mt-5 max-w-lg text-base text-white/80">
              Sentinel sends HTTP requests to your APIs and websites on a
              schedule, opens an incident when they stop responding, and keeps
              the response-time and uptime history behind it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/sign-up"
                className={buttonStyles({ variant: "primary", size: "md" })}
              >
                Create an account
              </Link>
              <Link
                href="/docs"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control border border-white/30 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/20"
              >
                Read the documentation
              </Link>
            </div>
          </div>

          <div className={`${glass} p-6 text-white`}>
            <p className="text-sm font-semibold">How an incident works</p>
            <ol className="mt-5 space-y-5">
              {timeline.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-6 shrink-0 items-center justify-center rounded-control bg-white/15 text-xs font-medium tabular-nums text-white"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{step.title}</p>
                    <p className="mt-0.5 text-sm text-white/75">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <Row
          title="Checks you control"
          description="Each monitor has its own schedule, timeout and sensitivity."
        >
          <Points
            items={[
              "Check every 60 seconds up to once a day.",
              "Set a request timeout from 1 to 30 seconds.",
              "Every result is recorded as up, down, timeout or error, with the HTTP status and response time.",
              "Group monitors into projects and see problems first in every list.",
            ]}
          />
        </Row>

        <Row
          title="Fewer false alarms"
          description="One failed request is not always an outage."
        >
          <Points
            items={[
              "Choose how many failures in a row open an incident, from 1 to 10.",
              "Choose how many successes in a row resolve it.",
              "Incidents keep the exact first-failure and first-recovery times, so durations are honest.",
              "Each incident page shows the checks recorded during it and the first ones after recovery.",
            ]}
          />
        </Row>

        <Row
          title="Numbers you can explain"
          description="The definitions are fixed and written down, so a figure means the same thing everywhere."
        >
          <Points
            items={[
              "Uptime is successful checks divided by all checks in the period. Timeouts and errors count as down.",
              "Average response time uses successful checks only.",
              "Unusually slow intervals are flagged on the response-time chart.",
              "Check history is kept for 90 days, with custom ranges from 1 hour to 90 days.",
            ]}
          />
        </Row>

        <Row
          title="Built to be careful with your data"
          description="Monitoring tools make requests on your behalf, so the safeguards matter."
        >
          <Points
            items={[
              "Monitors can only target public addresses. Private and internal addresses are rejected, and redirects are re-checked at every hop.",
              "Each account's data is isolated at the database level, not only in application code.",
              "Deleting your account starts a grace period you can cancel. After it ends, everything is removed.",
              "Sign-in and write requests are rate limited.",
            ]}
          />
        </Row>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="relative aspect-21/9 min-h-56 overflow-hidden rounded-panel border border-border bg-raised">
          <Image
            src="/images/blue-sky-buildings.webp"
            alt=""
            fill
            sizes="(min-width: 1152px) 1104px, 100vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-black/75 via-black/25 to-transparent"
          />
          <p className="absolute inset-x-0 bottom-0 max-w-xl p-6 text-lg font-semibold text-white sm:p-8">
            Most of what you run should be forgettable. Sentinel is for the
            moment it stops being.
          </p>
        </div>
      </section>

      <section className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6">
          <div>
            <h2 className="text-xl font-semibold">
              Add your first monitor in a minute.
            </h2>
            <p className="mt-1.5 text-fg-muted">
              Create an account, paste an endpoint URL, and the first check runs
              on the next cycle.
            </p>
          </div>
          <Link
            href="/sign-up"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            Get started
          </Link>
        </div>
      </section>
    </>
  );
}
