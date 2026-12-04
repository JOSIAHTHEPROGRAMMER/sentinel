import type { Metadata } from "next";
import { PageIntro } from "@/components/marketing/page-intro";
import { Photo } from "@/components/marketing/photo";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach the Sentinel team.",
};

const details = [
  {
    label: "General and support",
    value: "contact@sentinel.example",
    note: "Questions about your account or a monitor.",
  },
  {
    label: "Privacy",
    value: "privacy@sentinel.example",
    note: "Questions about your data or a deletion request.",
  },
  {
    label: "Security",
    value: "security@sentinel.example",
    note: "Report a vulnerability. Please include steps to reproduce.",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageIntro
        title="Contact"
        description="The fastest way to reach us is email. We read everything and reply in the order it arrives."
      />

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:gap-16">
        <div>
          <dl className="divide-y divide-border border-y border-border">
            {details.map((item) => (
              <div key={item.label} className="py-5">
                <dt className="text-ui text-fg-subtle">{item.label}</dt>
                <dd className="mt-1 font-medium">{item.value}</dd>
                <dd className="mt-0.5 text-sm text-fg-muted">{item.note}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <h2 className="text-sm font-semibold">Postal address</h2>
            <address className="mt-2 text-sm not-italic text-fg-muted">
              Sentinel Systems Ltd
              <br />
              100 Example Avenue, Suite 4
              <br />
              Springfield
            </address>
          </div>
        </div>

        <Photo src="/images/blue-windows.webp" className="self-start" />
      </section>
    </>
  );
}
