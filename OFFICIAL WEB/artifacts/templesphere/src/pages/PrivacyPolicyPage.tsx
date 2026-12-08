import { Link } from "wouter";
import { LegalLayout, Section, Bullets, DataTable, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

export default function PrivacyPolicyPage() {
  const e = LEGAL.emails;
  return (
    <LegalLayout
      title="Privacy Policy"
      summary="What personal data the TIRTHA platform collects, why, who it is shared with, and the choices and rights you have. Written to match how our software actually works."
    >
      <Section title="1. Who we are and what this policy covers">
        <p>{LEGAL.company} ("{LEGAL.brand}", "we", "us") builds and operates the TIRTHA Temple Management System. This policy covers:</p>
        <Bullets
          items={[
            <>the official website at <strong>tirtha.live</strong>, including the contact, demo and pricing pages;</>,
            <>the <strong>TIRTHA devotee mobile app</strong> (Android / iOS, package <code>tirtha.live.app</code>);</>,
            <>the <strong>Temple Admin Dashboard</strong> and <strong>Counter Software</strong> (desktop) used by temple staff;</>,
            <>the TIRTHA cloud API at <strong>{LEGAL.apiHost}</strong> that all of these use (together, the "Services").</>,
          ]}
        />
        <p>This policy is published in line with the Information Technology Act, 2000, the IT (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, and the Digital Personal Data Protection Act, 2023 ("DPDP Act").</p>
      </Section>

      <Section title="2. Our role: temple vs. TIRTHA">
        <p>Each temple that subscribes to TIRTHA decides what devotee information it collects at its counters and through its app — for example for darshan tickets, poojas, donations and hall bookings. For that devotee data the <strong>temple is the Data Fiduciary</strong> and TIRTHA acts as its <strong>Data Processor</strong>, processing the data only to provide the Services to that temple.</p>
        <p>TIRTHA is the Data Fiduciary for data about the people who use TIRTHA directly: temple administrators and staff accounts, devotee app accounts, website visitors, and anyone who contacts us or books a demo.</p>
      </Section>

      <Section title="3. Information we collect">
        <p>We only collect what the Services need to work. The table below lists each category exactly as it is stored by the platform.</p>
        <DataTable
          head={["Category", "What is collected", "Where it comes from"]}
          rows={[
            [<strong>Account details</strong>, "First and last name, email address, mobile number, password (stored only as a one-way bcrypt hash), role, profile photo, account status and last login time.", "You, when you register or when a temple admin creates a staff account."],
            [<strong>Google Sign-In</strong>, "Your Google account ID, name, email address and profile photo, and the phone number if you add one.", "Google, only if you choose “Continue with Google”."],
            [<strong>Devotee profile</strong>, "Gotra, date of birth, anniversary, postal address, and names, relationships and dates of birth of family members you add.", "You or the temple counter, optionally."],
            [<strong>Darshan tickets</strong>, "Ticket type, date and time slot, adult / child count, QR code, price and booking channel.", "Bookings made in the app or at the counter."],
            [<strong>Pooja & seva bookings</strong>, "Devotee name, phone, gotra, nakshatra, rashi, sankalpam names, family members (name, relationship, nakshatra, gotram, age), dates, attendance scans and prasadam status.", "Bookings made in the app or at the counter."],
            [<strong>Function hall bookings</strong>, "Name, phone, email, address, event type and title, guest count, dates and slot, special requests, advance / balance payments and caution deposit.", "Bookings made in the app or at the counter."],
            [<strong>Donations</strong>, "Donor name, phone, email, address, gotra, nakshatra, sankalpam, amount, category, and PAN — only when you want an 80G tax-exemption receipt.", "You or the temple counter."],
            [<strong>Laddu / prasadam orders</strong>, "Product, quantity, total price and a pickup token.", "Orders made in the app or at the counter."],
            [<strong>Payment records</strong>, "Amount, currency, method, Razorpay order ID, payment ID and signature, payment status, refund status and receipt number.", "Razorpay and the temple counter. We never receive or store your card number, CVV, UPI PIN or bank login."],
            [<strong>Support requests</strong>, "Name, phone, email, temple, related booking, subject and description.", "The website contact form, the app's help section, or the counter."],
            [<strong>Temple staff records</strong>, "Employee code, designation, department, joining date, salary, contact details, shifts, and attendance check-in / check-out times.", "The temple administrator."],
            [<strong>Device & security data</strong>, "Push-notification (FCM) token, sign-in sessions with IP address, browser / device user agent, and audit-log entries of actions taken by staff accounts.", "Your device and our servers, automatically."],
            [<strong>Uploaded images</strong>, "Temple photos, banners, festival galleries and profile photos uploaded by temple admins.", "Temple admins."],
          ]}
        />
        <p>We do <strong>not</strong> collect your precise location, contacts, call logs, SMS, camera or microphone data. The website and apps do not contain advertising or third-party analytics / tracking SDKs.</p>
      </Section>

      <Section title="4. Why we use your information">
        <Bullets
          items={[
            "To create and secure your account and keep you signed in.",
            "To issue darshan tickets, confirm pooja and hall bookings, verify QR codes at the temple, and manage prasadam pickup.",
            "To process payments through Razorpay, issue receipts and, where you provide PAN, 80G donation receipts.",
            "To send you receipts and booking updates by WhatsApp, SMS, email or push notification, and temple announcements you have opted to receive through the app.",
            "To let temples run their operations: counters, accounting, inventory, staff attendance and reports.",
            "To detect and prevent fraud, abuse and unauthorised access (for example login lock-outs, rate limiting and audit logs).",
            "To answer support requests and demo enquiries.",
            "To meet legal, tax and accounting obligations.",
          ]}
        />
        <p>We rely on your consent (which you can withdraw), on the performance of the service you asked for, and on legitimate uses permitted under the DPDP Act such as compliance with law. We do not use your data to build advertising profiles.</p>
      </Section>

      <Section title="5. Who we share it with">
        <p><strong>We do not sell or rent personal data.</strong> We share it only with:</p>
        <DataTable
          head={["Recipient", "Purpose", "Data shared"]}
          rows={[
            ["The temple you book with or donate to", "Delivering the service at the temple and keeping its records", "Your booking, donation and receipt details"],
            ["Razorpay", "Online payments, refunds", "Amount, order details, and the contact details needed for checkout"],
            ["Google (Google Sign-In, Firebase Cloud Messaging)", "Signing in, push notifications", "Google account identifiers; device push token"],
            ["Meta (WhatsApp Cloud API)", "Sending receipts and booking confirmations on WhatsApp", "Phone number, name, receipt / booking details"],
            ["Twilio and email (SMTP) providers", "SMS and email notifications", "Phone number or email address, message content"],
            ["Cloudinary", "Storing and serving uploaded images", "Images uploaded by temple admins"],
            ["Cloud hosting and database providers", "Running the TIRTHA servers and database", "All platform data, stored on our behalf"],
            ["Government or law-enforcement authorities", "Where required by law or a valid legal order", "Only what is legally required"],
          ]}
        />
        <p>Service providers may only use the data to provide their service to us. If TIRTHA is merged or acquired, data may transfer to the successor under this policy, and we will notify you.</p>
      </Section>

      <Section title="6. How we protect your data">
        <p>Our safeguards include encrypted HTTPS connections, bcrypt password hashing, signed access tokens, account lock-out after repeated failed logins, rate limiting, security headers, role-based permissions, per-temple data separation and audit logs. See <Link href="/data-safety" className="text-primary underline underline-offset-2">Data Safety & Security</Link> for details. No system is perfectly secure; if a breach affects you we will notify you and the relevant authorities as required by law.</p>
      </Section>

      <Section title="7. How long we keep it">
        <Bullets
          items={[
            "Account and profile data: while your account is active, then deleted within 30 days of a verified deletion request (see below for exceptions).",
            "Sign-in sessions: until you log out or the session expires (at most 90 days).",
            "Receipts, payments, donations and other financial records: for the period required by Indian tax and accounting laws, even after an account is deleted.",
            "Temple data: for the subscription term; after termination the temple may export it for 30 days, after which it may be permanently deleted.",
            "Support tickets and audit logs: as long as needed to resolve the issue and investigate security events.",
          ]}
        />
      </Section>

      <Section title="8. Your rights and choices">
        <p>Under the DPDP Act and other applicable law you can:</p>
        <Bullets
          items={[
            "access a summary of the personal data we hold about you;",
            "correct or update inaccurate or incomplete data;",
            <>request erasure of your data and account — see <Link href="/delete-account" className="text-primary underline underline-offset-2">Account & Data Deletion</Link>;</>,
            "withdraw consent, for example by turning off notifications in your phone settings or signing out of Google Sign-In;",
            "nominate another person to exercise your rights in case of death or incapacity;",
            "raise a grievance with us, and then with the Data Protection Board of India.",
          ]}
        />
        <p>For data a temple collected about you, we will forward your request to that temple and help it respond. Email <Mail to={e.privacy} /> from the email or phone number linked to your account so we can verify you.</p>
      </Section>

      <Section title="9. Children">
        <p>TIRTHA accounts are for people aged 18 and over. Devotees may add family members, including children, to pooja sankalpam or hall bookings; by doing so you confirm you are the parent or lawful guardian, or have their permission. We do not knowingly create accounts for children or track their behaviour. Contact us to remove a child's data.</p>
      </Section>

      <Section title="10. Storage location">
        <p>Your data is stored on cloud servers operated by our hosting providers. Some providers (such as Google, Meta, Twilio, Cloudinary and Razorpay's partners) may process data outside India. Where they do, we rely on their contractual safeguards and only transfer data as permitted under Indian law.</p>
      </Section>

      <Section title="11. Changes to this policy">
        <p>We will update the "Last updated" date when this policy changes, and notify you in the app or by email for significant changes.</p>
      </Section>

      <Section title="12. Contact and Grievance Officer">
        <p>Privacy questions: <Mail to={e.privacy} /></p>
        <p>Grievance Officer (IT Rules 2011 / DPDP Act): <Mail to={e.grievance} />. We acknowledge grievances within 72 hours and resolve them within 30 days.</p>
        <p>{LEGAL.company}, {LEGAL.address}.</p>
      </Section>
    </LegalLayout>
  );
}
