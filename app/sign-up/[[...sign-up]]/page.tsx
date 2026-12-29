"use client";
import { SignUp } from "@clerk/nextjs";
import { Suspense, useState } from "react";

export default function SignUpPage() {
  const [confirmAdult, setConfirmAdult] = useState(false);
  return (
    <div style={{ display: "flex", minHeight: "100vh", flexDirection: "column", gap: 16, alignItems: "center", justifyContent: "center", padding: 20 }}>
      <label htmlFor="lendloop-confirm-adult" style={{ display: "flex", gap: 10, maxWidth: 400, fontSize: 14, lineHeight: 1.5 }}>
        <input id="lendloop-confirm-adult" type="checkbox" checked={confirmAdult} onChange={(e) => setConfirmAdult(e.target.checked)} style={{ marginTop: 3 }} />
        <span>
          I confirm I am 18 or older and I agree to the <a href="/terms">Terms of Service</a> and{" "}
          <a href="/privacy">Privacy Policy</a>. Nothing is saved until you confirm and create the account.
        </span>
      </label>
      {confirmAdult ? (
        <Suspense>
          <SignUp />
        </Suspense>
      ) : (
        <p style={{ fontSize: 13, opacity: 0.75 }}>Tick the confirmation above to create your account.</p>
      )}
    </div>
  );
}
