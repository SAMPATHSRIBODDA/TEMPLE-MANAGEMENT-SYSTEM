import { Link } from "wouter";
import { LegalLayout, Section, Bullets, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

const linkCls = "text-primary underline underline-offset-2";

export default function TermsPage() {
  const e = LEGAL.emails;
  return (
    <LegalLayout
      title="Terms & Conditions"
      summary="The agreement between TIRTHA, the temples that subscribe to our platform, and the devotees who use the TIRTHA app and website."
    >
      <Section title="1. Acceptance">
        <p>These Terms govern your use of the TIRTHA website, devotee mobile app, Temple Admin Dashboard, Counter Software and API (the "Services"), provided by {LEGAL.company} ("{LEGAL.brand}", "we"). By creating an account, signing in, booking, donating or subscribing, you agree to these Terms, the <Link href="/privacy-policy" className={linkCls}>Privacy Policy</Link> and the <Link href="/refund-policy" className={linkCls}>Refund & Cancellation Policy</Link>. If you accept on behalf of a temple or trust, you confirm you are authorised to bind it.</p>
      </Section>

      <Section title="2. Who uses the Services">
        <Bullets
          items={[
            <><strong>Temples ("Customers")</strong> subscribe to manage darshan ticketing, poojas and sevas, donations, laddu prasadam, function halls, accounting, inventory, staff and announcements.</>,
            <><strong>Temple staff</strong> use accounts created and controlled by their temple administrator, with permissions set by role.</>,
            <><strong>Devotees</strong> use the mobile app or counters to view temple information and festivals, book tickets and poojas, donate, order prasadam, and receive receipts and announcements.</>,
          ]}
        />
      </Section>

      <Section title="3. Accounts and security">
        <Bullets
          items={[
            "You must be at least 18 years old to create an account, and give accurate details.",
            "Keep your password confidential. You are responsible for activity on your account; tell us at once if you suspect misuse.",
            "For security, accounts are temporarily locked after 5 failed sign-in attempts. Temple administrators are responsible for creating, changing and removing their staff accounts and permissions promptly, including when staff leave.",
            "If you sign in with Google, Google's terms also apply to that sign-in.",
          ]}
        />
      </Section>

      <Section title="4. Terms for devotees">
        <Bullets
          items={[
            "Bookings, tickets, pooja schedules, timings, prices, prasadam and hall availability are set by each temple. The temple — not TIRTHA — provides the religious services and decides admission, rituals and conduct on its premises.",
            "Darshan tickets are valid only for the date and slot shown and expire automatically after that date. Tickets and booking QR codes may be scanned once per entry or day and must not be copied or resold.",
            "Donations are voluntary contributions to the temple. 80G receipts are issued only where the temple is eligible and you provide a valid PAN.",
            "Refunds and cancellations follow our Refund & Cancellation Policy and the temple's rules.",
            "Notifications, announcements and festival information are provided by the temple for convenience and may change.",
          ]}
        />
      </Section>

      <Section title="5. Terms for temples (subscriptions)">
        <Bullets
          items={[
            "Plans (for example “Software Only” and “Software + Mobile App”) are billed monthly or yearly, in advance, in Indian Rupees and exclusive of GST. Features, counters and licences depend on the plan you choose.",
            "We may change prices with 30 days' notice; changes apply from your next billing cycle.",
            "If payment is not received within 7 days of the due date the subscription may be suspended; subscriptions unpaid for more than 30 days may be terminated.",
            "You are responsible for the lawfulness of the data you enter: you must have a lawful basis (such as consent) to collect devotee data, display any notices required by law at your counters, and respond to devotees' requests about their data. TIRTHA processes this data on your instructions as your Data Processor.",
            "You are responsible for the accuracy of your prices, receipts, tax settings (including 80G eligibility), bank details and accounting records produced from the platform.",
            "You must collect cash and online payments for your own services lawfully and handle refunds to devotees as described in your published policy.",
          ]}
        />
      </Section>

      <Section title="6. Payments">
        <p>Online payments are processed by Razorpay and are subject to Razorpay's terms. TIRTHA never stores your card, UPI or bank login details. A booking or donation is confirmed only after the payment is verified. Counter payments in cash or other modes are collected directly by the temple, which issues the receipt.</p>
      </Section>

      <Section title="7. Acceptable use">
        <p>You must not:</p>
        <Bullets
          items={[
            "use the Services for anything unlawful, fraudulent, or to collect funds under false pretences;",
            "upload content that is obscene, defamatory, hateful, infringing, or that hurts religious sentiments;",
            "access another temple's data, another person's account, or any part of the system you are not authorised to use;",
            "probe, scan, overload, reverse-engineer or bypass the security of the Services, or use bots to book tickets in bulk;",
            "resell, sublicense or white-label the Services except under a written agreement with us;",
            "send spam or unsolicited messages through the notification, WhatsApp or SMS features.",
          ]}
        />
      </Section>

      <Section title="8. Data ownership">
        <p>Devotee data, transaction records and operational data that a temple enters remain the temple's property. The temple grants TIRTHA a limited licence to host and process it solely to provide and secure the Services. Our handling of personal data is described in the <Link href="/privacy-policy" className={linkCls}>Privacy Policy</Link> and <Link href="/data-safety" className={linkCls}>Data Safety & Security</Link> pages.</p>
      </Section>

      <Section title="9. Intellectual property">
        <p>The TIRTHA software, apps, designs, logos and documentation belong to {LEGAL.company} and its licensors. Your subscription or app use gives you a limited, non-exclusive, non-transferable right to use the Services while these Terms apply. Temple names, images and content uploaded by a temple remain that temple's property; the temple grants us the right to display them within the Services.</p>
      </Section>

      <Section title="10. Third-party services">
        <p>The Services rely on third parties including Razorpay, Google, Meta (WhatsApp), Twilio, Cloudinary and our hosting providers. Their availability and terms are outside our control, and links to maps, videos or other sites are provided for convenience.</p>
      </Section>

      <Section title="11. Availability and service levels">
        <p>We target 99.9% monthly uptime for the cloud Services, excluding scheduled maintenance (announced at least 48 hours in advance) and events beyond our reasonable control. Service credits for downtime below this level are available to subscribing temples on request. The Counter Software can continue certain operations offline and synchronise when the connection returns.</p>
      </Section>

      <Section title="12. Suspension and termination">
        <p>Either a temple or TIRTHA may end a subscription with 30 days' written notice. We may suspend or terminate access immediately for non-payment, material breach, illegal use, or a security threat. After termination a temple may export its data for 30 days; after that it may be permanently deleted, except records we must keep by law. Devotees may delete their account at any time — see <Link href="/delete-account" className={linkCls}>Account & Data Deletion</Link>.</p>
      </Section>

      <Section title="13. Disclaimers">
        <p>The Services are provided "as is" and "as available". We do not guarantee that they will be uninterrupted or error-free, or that temple information such as timings, festivals or availability is always current. TIRTHA is not responsible for the religious services, conduct, premises or decisions of any temple.</p>
      </Section>

      <Section title="14. Limitation of liability">
        <p>To the extent permitted by law, TIRTHA is not liable for indirect, incidental, special or consequential losses, or loss of profits or data. Our total liability for any claim relating to the Services is limited to the subscription fees paid by the temple in the three months before the claim or, for devotees, the amount paid through the Services for the transaction concerned.</p>
      </Section>

      <Section title="15. Indemnity">
        <p>You agree to compensate TIRTHA for claims arising from your breach of these Terms, your misuse of the Services or, for temples, the data and content you submit and the services you provide to devotees.</p>
      </Section>

      <Section title="16. Governing law and disputes">
        <p>These Terms are governed by the laws of India. The parties will first try to resolve any dispute through good-faith discussion; failing that, the courts of {LEGAL.jurisdiction} have exclusive jurisdiction.</p>
      </Section>

      <Section title="17. Changes">
        <p>We may update these Terms. We will update the date above and give notice of significant changes in the app, the dashboard or by email. Continuing to use the Services after the change means you accept it.</p>
      </Section>

      <Section title="18. Contact">
        <p>Legal questions: <Mail to={e.legal} /> · Grievances: <Mail to={e.grievance} /></p>
        <p>{LEGAL.company}, {LEGAL.address}.</p>
      </Section>
    </LegalLayout>
  );
}
