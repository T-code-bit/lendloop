import Board from '@/components/Board';
import { SignInButton, SignUpButton, Show, UserButton } from '@clerk/nextjs';

export default function Page() {
  const clerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const live = clerk && !!process.env.NEXT_PUBLIC_CONVEX_URL;
  return (
    <main>
      <section className="hero">
        <p>🌿 Neighbourhood tool library</p>
        <h1>LendLoop</h1>
        <p>Borrow what you need. Lend what you don’t.</p>
        {clerk ? (
          <>
            <Show when="signed-out">
              <div className="row">
                <SignInButton mode="modal"><button>Sign in to lend or borrow</button></SignInButton>
                <SignUpButton mode="modal"><button>Create account</button></SignUpButton>
              </div>
            </Show>
            <Show when="signed-in"><UserButton /></Show>
          </>
        ) : (
          <p><button disabled>Sign in to lend or borrow</button> <small>Add Clerk keys to enable (see README). Demo board below.</small></p>
        )}
      </section>
      {live ? (
        <>
          <Show when="signed-out"><Board mode="public" /></Show>
          <Show when="signed-in"><Board mode="live" /></Show>
        </>
      ) : clerk ? (
        <>
          <Show when="signed-out"><Board mode="demo-public" /></Show>
          <Show when="signed-in"><Board mode="demo" /></Show>
        </>
      ) : (
        <Board mode="demo" />
      )}
      <footer className="muted" style={{ marginTop: 40 }}>
        Public view shows name + category only. Roles enforced in Convex functions, not just UI.
      </footer>
    </main>
  );
}
