import { LegalLayout, Section, Bullets, DataTable, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

export default function RefundPolicyPage() {
  const e = LEGAL.emails;
  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      summary="How cancellations and refunds work for devotees' bookings and donations, and for temples' TIRTHA subscriptions."
    >
      <Section title="Part A — Devotee bookings, donations and prasadam">
        <p>Payments for darshan tickets, poojas and sevas, laddu prasadam, function halls and donations are made to the <strong>temple</strong>. The temple provides the service and decides cancellations and refunds; TIRTHA provides the software and payment workflow. Where a temple publishes stricter or more generous rules at its counter or in the app, those rules apply.</p>
        <DataTable
          head={["Item", "Cancellation", "Refund"]}
          rows={[
            ["Darshan / entry tickets", "Valid only for the date and slot booked; unused tickets expire automatically after that date.", "Not refundable once issued, unless the temple cancels or closes the darshan slot."],
            ["Pooja & seva bookings", "Request cancellation from the temple before the first scheduled pooja date.", "At the temple's discretion. No refund for pooja days already performed or prasadam already issued."],
            ["Function hall bookings", "Request cancellation from the temple with your booking number.", "Advance refunds follow the temple's hall rules. The caution deposit is refunded in full after the post-event inspection, less any damage or cleaning charges."],
            ["Laddu / prasadam orders", "Cannot be cancelled after the pickup token is issued.", "Not refundable once collected. If the temple cannot supply the order, it is refunded."],
            ["Donations", "Donations are voluntary offerings and cannot be cancelled.", "Not refundable, except a duplicate payment or a wrong amount caused by a technical error, if reported within 7 days."],
          ]}
        />
        <p><strong>Failed or duplicate online payments:</strong> if money is debited but the booking or donation is not confirmed, the payment is automatically reversed by Razorpay and your bank, usually within 5–7 business days. Contact us with your payment ID if it has not arrived.</p>
        <p><strong>How to request:</strong> contact the temple's help desk (shown on the temple page in the app), or raise a support request in the app or at <Mail to={e.support} /> with your receipt or booking number. Approved online refunds are returned to the original payment method within 5–7 business days of approval; counter payments are refunded at the temple counter. The booking or receipt is then marked cancelled and refunded in your history.</p>
      </Section>

      <Section title="Part B — TIRTHA subscriptions for temples">
        <Bullets
          items={[
            <><strong>Trial:</strong> no charge is made during a trial, so no refund applies.</>,
            <><strong>Monthly plans:</strong> fees are non-refundable once the billing cycle has started. If you cancel, you keep access until the end of the paid month.</>,
            <><strong>Yearly plans:</strong> if you cancel within 14 days of a new or renewed yearly term, we refund the unused months pro-rata. After 14 days the fee is non-refundable but access continues to the end of the term.</>,
            <><strong>Service credits:</strong> if monthly uptime falls below 99.9% (excluding announced maintenance) and this materially disrupted your operations, you may request a credit or refund proportionate to the downtime.</>,
            <><strong>Billing errors and duplicate charges:</strong> refunded in full for the excess amount within 7 business days of confirmation.</>,
            <><strong>Non-refundable:</strong> onboarding or implementation fees, professional or white-label customisation work already delivered, and periods already used.</>,
          ]}
        />
        <p>To request a refund, email <Mail to={e.billing} /> from your registered address with your temple name, plan and reason. We reply within 3 business days; approved refunds reach the original payment method within 7–10 business days. If you disagree with the outcome, write to our Grievance Officer at <Mail to={e.grievance} />; we resolve billing disputes within 14 business days.</p>
      </Section>

      <Section title="Contact">
        <p>Devotee refunds: the temple help desk or <Mail to={e.support} /> · Subscription billing: <Mail to={e.billing} /> · Phone: {LEGAL.phone}</p>
      </Section>
    </LegalLayout>
  );
}
