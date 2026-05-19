import { roleSchema } from "@saas/auth/src/roles";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { auth } from "../../middlewares/auth";

export async function getMembership(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .get('/organizations/:slug/membership', {
        schema: {
            tags: ['organizations'],
            summary: 'Get the current user membership for an organization',
            security: [{ bearerAuth: [] }],
            params: z.object({
                slug: z.string(),
            }),
            response: {
                200: z.object({
                    membership: z.object({
                        id: z.string(),
                        role: roleSchema,
                        organizationid: z.string(),
                    }),
                }),
                401: z.object({
                    message: z.string(),
                }),
            }
        }
    }
    , async (request, reply) => {
        const { slug } = request.params

        const { membership } = await request.getUserMembership(slug)

        return { 
            membership: {
                id: membership.id,
                role: membership.role,
                organizationid: membership.organizationId,
            }
        }
    })
}