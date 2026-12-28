import {clerkMiddleware} from '@clerk/nextjs/server';
const handler = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? clerkMiddleware() : () => undefined;
export default handler;
export const config={matcher:['/((?!_next|.*\\..*).*)']};
