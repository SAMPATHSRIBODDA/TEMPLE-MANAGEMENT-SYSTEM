import { Link } from "wouter";
import { LegalLayout, Section, Bullets, DataTable, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

const linkCls = "text-primary underline underline-offset-2";

export default function DataSafetyPage() {
  const e = LEGAL.emails;
  return (
    <LegalLayout
      title="Data Safety & Security"
      summary="A plain summary of what the TIRTHA app and platform collect and share, and the technical safeguards built into our software. It matches the Data safety section of our app store listing."
    >
      <Section title="At a glance">
        <Bullets
          items={[
            <><strong>No data sold.</strong> We do not sell personal data, show ads, or use advertising or analytics trackers.</>,
            <><strong>Encrypted in transit.</strong> The apps and website talk to our servers only over HTTPS (TLS).</>,
            <><strong>You can request deletion.</strong> See <Link href="/delete-account" className={linkCls}>Account & Data Deletion</Link>.</>,
            <><strong>Payments handled by Razorpay.</strong> We never see or store your card number, CVV, UPI PIN or bank login.</>,
            <><strong>Minimal device access.</strong> The app does not access your location, contacts, camera, microphone, SMS or call logs.</>,
          ]}
        />
      </Section>

      <Section title="Data the devotee app collects">
        <DataTable
          head={["Data type", "Collected", "Purpose", "Required?"]}
          rows={[
            ["Name, email address, phone number", "Yes", "Account, bookings, receipts, support", "Required for an account"],
            ["Postal address", "Yes", "Donation and hall-booking receipts", "Optional"],
            ["Other personal info (gotra, nakshatra, rashi, date of birth, family members, sankalpam names)", "Yes", "Pooja sankalpam, temple records", "Optional"],
            ["PAN", "Yes", "80G donation receipts", "Optional"],
            ["Purchase history (tickets, poojas, donations, prasadam, hall bookings)", "Yes", "Showing your bookings and receipts", "Required for those features"],
            ["Payment info (card / UPI / bank)", "No — entered only in Razorpay's checkout", "—", "—"],
            ["Profile photo", "Only from Google Sign-In, if used", "Display in your profile", "Optional"],
            ["Device ID (push-notification token)", "Yes", "Booking updates and temple announcements", "Optional"],
            ["Location, contacts, photos/media library, audio, SMS, call logs", "No", "—", "—"],
            ["App activity, web browsing, crash analytics, advertising ID", "No", "—", "—"],
          ]}
        />
      </Section>

      <Section title="Data shared with others">
        <DataTable
          head={["Shared with", "Why"]}
          rows={[
            ["The temple you transact with", "To provide the darshan, pooja, prasadam, hall or donation service and keep its records"],
            ["Razorpay", "To process online payments and refunds"],
            ["Google (Sign-In, Firebase Cloud Messaging)", "To sign you in and deliver push notifications"],
            ["Meta WhatsApp Cloud API, Twilio, email providers", "To deliver receipts and booking confirmations to you"],
          ]}
        />
        <p>Our hosting, database and image-storage providers (including Cloudinary) process data only on our behalf. Full details are in the <Link href="/privacy-policy" className={linkCls}>Privacy Policy</Link>.</p>
      </Section>

      <Section title="App permissions">
        <DataTable
          head={["Permission", "Why the app asks for it"]}
          rows={[
            ["Internet / network access", "To load temple information and make bookings"],
            ["Notifications", "Booking confirmations, receipts and temple announcements. You can switch these off in your phone's settings."],
            ["Vibration", "To alert you when a notification arrives"],
            ["Storage (older Android versions)", "To save or share tickets and receipts you choose to download"],
          ]}
        />
        <p>App data is kept in the app's private storage on your phone and is excluded from Android cloud backups. Uninstalling the app removes it from your device.</p>
      </Section>

      <Section title="How the platform protects data">
        <DataTable
          head={["Safeguard", "What it does"]}
          rows={[
            ["HTTPS / TLS", "Encrypts all traffic between the apps, website and our API."],
            ["Password hashing", "Passwords are stored only as bcrypt hashes; nobody at TIRTHA or the temple can read them."],
            ["Signed tokens and revocable sessions", "Sign-ins use signed JSON Web Tokens. Each session is recorded with its device so it can be ended on logout."],
            ["Account lock-out", "After 5 failed sign-in attempts the account is locked for 15 minutes."],
            ["Rate limiting", "Limits on sign-in and API requests slow down password-guessing and abuse."],
            ["Secure HTTP headers", "Standard security headers protect browsers against common attacks such as clickjacking and content sniffing."],
            ["Restricted cross-origin access", "The API only accepts browser requests from TIRTHA's own domains."],
            ["Role-based permissions", "Staff see only the modules their temple administrator grants them."],
            ["Per-temple data separation", "Every record is tagged with the temple it belongs to, so each temple works with its own data."],
            ["Audit logs", "Staff actions are recorded with user, time, IP address and device for accountability."],
            ["Payment verification", "Before an online booking or donation is confirmed, the server checks with Razorpay that the payment was completed for the exact amount and has not been used before."],
          ]}
        />
      </Section>

      <Section title="Reporting a security issue">
        <p>If you believe you have found a vulnerability, email <Mail to={e.security} /> with the details and steps to reproduce. Please do not access other people's data, disrupt the service, or disclose the issue publicly until we have fixed it. We will acknowledge your report and keep you updated.</p>
        <p>If we become aware of a personal-data breach, we will inform affected users and the Data Protection Board of India / CERT-In as required by law.</p>
      </Section>
    </LegalLayout>
  );
}
