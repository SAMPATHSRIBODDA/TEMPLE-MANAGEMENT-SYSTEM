import { LegalLayout, Section, Bullets, DataTable, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

export default function AccountDeletionPage() {
  const e = LEGAL.emails;
  const subject = encodeURIComponent("TIRTHA account deletion request");
  const body = encodeURIComponent(
    "Please delete my TIRTHA account and associated personal data.\n\nRegistered email or mobile number: \nName: \nTemple (if staff): \n"
  );
  return (
    <LegalLayout
      title="Account & Data Deletion"
      summary="How to delete your TIRTHA devotee app account or staff account, and what happens to your data."
    >
      <Section title="How to request deletion">
        <Bullets
          items={[
            <>Email <Mail to={e.privacy} /> <strong>from the email address registered to your account</strong>, or include your registered mobile number, with the subject “Account deletion request”.</>,
            "We may ask you to confirm the request from your registered email or phone, to make sure nobody else is deleting your account.",
            "We confirm receipt within 72 hours and complete the deletion within 30 days.",
            "Temple staff: ask your temple administrator, who can deactivate your account; you can also write to us directly.",
          ]}
        />
        <a
          href={`mailto:${e.privacy}?subject=${subject}&body=${body}`}
          className="inline-flex mt-2 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
        >
          Email a deletion request
        </a>
      </Section>

      <Section title="What is deleted">
        <DataTable
          head={["Data", "What happens"]}
          rows={[
            ["Account (name, email, phone, password hash, profile photo, Google Sign-In link)", "Deleted"],
            ["Devotee profile (gotra, date of birth, anniversary, address, family members)", "Deleted"],
            ["Push-notification token and sign-in sessions", "Deleted; you are signed out on all devices"],
            ["Support requests", "Deleted, or anonymised if still needed to resolve an open issue"],
          ]}
        />
      </Section>

      <Section title="What we have to keep">
        <p>Indian tax and accounting laws require temples to keep financial records. These are kept for the legally required period even after your account is deleted, and are no longer linked to an app account:</p>
        <Bullets
          items={[
            "receipts, payment and refund records;",
            "donation records, including the PAN given for 80G receipts;",
            "audit-log entries needed for security and fraud investigations.",
          ]}
        />
        <p>Once that period ends, these records are deleted or anonymised.</p>
      </Section>

      <Section title="Partial deletion">
        <p>You don't have to delete your whole account. You can ask us to remove specific details (for example your address, family members or date of birth), or ask us to correct them. To stop notifications, turn them off in your phone's settings.</p>
      </Section>
    </LegalLayout>
  );
}
