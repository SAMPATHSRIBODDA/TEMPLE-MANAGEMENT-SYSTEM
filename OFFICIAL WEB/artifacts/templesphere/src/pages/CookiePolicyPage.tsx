import { LegalLayout, Section, DataTable, Mail } from "@/components/LegalLayout";
import { LEGAL } from "@/lib/legal";

export default function CookiePolicyPage() {
  return (
    <LegalLayout
      title="Cookie Policy"
      summary="How the TIRTHA website and web apps use cookies and browser storage. In short: no advertising or analytics cookies."
    >
      <Section title="1. The tirtha.live website">
        <p>The public website does <strong>not</strong> set advertising, analytics or tracking cookies, and does not use third-party trackers. Contact and demo forms send your details directly to our support system; they are not stored in cookies.</p>
        <p>If you open a link to Google Maps, YouTube or another site from a temple's page, that site may set its own cookies under its own policy.</p>
      </Section>

      <Section title="2. Temple Admin Dashboard and Counter Software">
        <p>These sign-in apps use your browser's local storage (not advertising cookies) for things they need to work:</p>
        <DataTable
          head={["Item", "Purpose", "How long"]}
          rows={[
            ["Access and refresh tokens", "Keep you signed in securely", "Until you log out or the session expires"],
            ["Signed-in user profile", "Show your name and role, and the modules you can use", "Until you log out"],
            ["Interface preferences (such as a collapsed sidebar)", "Remember your layout", "Until you clear browser storage"],
          ]}
        />
        <p>These are strictly necessary, so they do not need a consent banner. Blocking or clearing them will sign you out.</p>
      </Section>

      <Section title="3. Mobile app">
        <p>The mobile app does not use cookies. It keeps your sign-in session, profile and notification token in its private on-device storage, which is excluded from Android cloud backups and removed when you uninstall the app.</p>
      </Section>

      <Section title="4. Managing storage">
        <p>You can delete cookies and site data at any time in your browser settings. If we ever introduce optional analytics cookies, we will update this policy and ask for your consent first.</p>
      </Section>

      <Section title="5. Contact">
        <p>Questions: <Mail to={LEGAL.emails.privacy} /></p>
      </Section>
    </LegalLayout>
  );
}
