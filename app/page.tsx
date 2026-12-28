
import Board from '@/components/Board';
import {SignInButton,SignedIn,SignedOut,UserButton} from '@clerk/nextjs';
export default function Page(){const clerk=!!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
 return <main><section className='hero'><p>🌿 Neighbourhood tool library</p><h1>LendLoop</h1><p>Borrow what you need. Lend what you don’t.</p>
 {clerk?<><SignedOut><SignInButton mode='modal'><button>Sign in to lend or borrow</button></SignInButton></SignedOut><SignedIn><UserButton/></SignedIn></>:<p><button disabled>Sign in to lend or borrow</button> <small>Add Clerk keys to enable (see README). Demo board below.</small></p>}
 </section>{clerk?<><SignedOut><Board signedIn={false}/></SignedOut><SignedIn><Board signedIn/></SignedIn></>:<Board signedIn/>}
 <footer className='muted' style={{marginTop:40}}>Public view shows name + category only. Roles enforced in Convex functions, not just UI.</footer></main>;}
