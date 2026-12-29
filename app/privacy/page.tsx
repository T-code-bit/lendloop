export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: "48px 20px", lineHeight: 1.65 }}>
      <p style={{ fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", opacity: 0.7 }}>Draft — pending review</p>
      <h1>Privacy Policy</h1>
      <p>LendLoop, operated by Tribal Tech Nexus (Eldoret, Kenya). Last updated 29 December 2026.</p>
      <p><strong>What we collect.</strong> Account details you provide at sign-up (via Clerk), items you list or borrow, messages and transaction records needed to run lending between users.</p>
      <p><strong>Why.</strong> To run your account, match lenders and borrowers, and keep records of loans. We do not sell your data and we do not run advertising or analytics trackers.</p>
      <p><strong>Processors.</strong> Hosting (Vercel), authentication (Clerk) and database (Convex) process data only to provide those services.</p>
      <p><strong>Your rights.</strong> Under Kenya's Data Protection Act, 2019 you may ask to access, correct or delete your personal data via the contact details in the app.</p>
      <p><strong>Age.</strong> LendLoop accounts are for adults (18+).</p>
      <p><a href="/terms">Terms of Service</a> · <a href="/">Back to LendLoop</a></p>
    </main>
  );
}
