import { Link } from "wouter";
import { LegalLayout, Section, Bullets, DataTable, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

export default function ShippingPolicyPage() {
  const e = LEGAL.emails;
  return (
    <LegalLayout
      title="Shipping & Delivery Policy"
      summary="TIRTHA does not ship physical goods by courier. Here is how each service is delivered."
    >
      <Section title="Delivery for devotees">
        <DataTable
          head={["Service", "How it is delivered", "When"]}
          rows={[
            ["Darshan tickets", "QR ticket in the app's bookings section, or printed at the counter", "Immediately after the payment is confirmed"],
            ["Pooja & seva bookings", "Booking confirmation with a booking code and QR in the app; the pooja is performed at the temple on the booked dates", "Confirmation immediately; service on the booked dates"],
            ["Function hall bookings", "Booking confirmation with booking number and QR code", "Immediately after the advance is confirmed"],
            ["Laddu / prasadam", "Collected in person at the temple's prasadam counter using the pickup token", "During counter hours on the date of the order"],
            ["Donation receipts (including 80G)", "In the app, and by WhatsApp, SMS or email where available", "Immediately after the payment is confirmed"],
          ]}
        />
        <p>Prasadam that comes with a pooja is given at the temple as set out in the booking. If you have not received a confirmation within 30 minutes of a successful payment, contact the temple help desk or <Mail to={e.support} /> with your payment ID.</p>
      </Section>

      <Section title="Delivery for temples (subscriptions)">
        <Bullets
          items={[
            "Login access to the Temple Admin Dashboard is activated after the subscription is confirmed.",
            "The Counter Software installer and the temple's mobile-app setup are provided electronically during onboarding.",
            "Onboarding, data migration and staff training are scheduled with you after sign-up.",
          ]}
        />
      </Section>

      <Section title="Questions">
        <p>See also our <Link href="/refund-policy" className="text-primary underline underline-offset-2">Refund & Cancellation Policy</Link>. Contact <Mail to={e.support} /> or {LEGAL.phone}.</p>
      </Section>
    </LegalLayout>
  );
}
