
import {defineSchema,defineTable} from 'convex/server'; import {v} from 'convex/values';
export default defineSchema({
 users:defineTable({clerkId:v.string(),name:v.string(),email:v.optional(v.string()),role:v.union(v.literal('admin'),v.literal('user')),trustedLender:v.boolean()}).index('by_clerk',['clerkId']),
 tools:defineTable({ownerId:v.id('users'),name:v.string(),category:v.string(),condition:v.string(),description:v.string(),available:v.boolean()}).index('by_owner',['ownerId']).index('by_category',['category']),
 requests:defineTable({toolId:v.id('tools'),borrowerId:v.id('users'),start:v.number(),end:v.number(),status:v.union(v.literal('pending'),v.literal('approved'),v.literal('declined'),v.literal('returned')),reminderSentAt:v.optional(v.number())}).index('by_tool',['toolId']).index('by_borrower',['borrowerId']).index('by_status_end',['status','end']),
 automationEvents:defineTable({requestId:v.id('requests'),kind:v.string(),idempotencyKey:v.string(),createdAt:v.number(),detail:v.optional(v.string())}).index('by_key',['idempotencyKey']).index('by_request',['requestId']),
});
