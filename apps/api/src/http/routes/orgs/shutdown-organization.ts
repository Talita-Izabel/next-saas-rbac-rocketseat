import { organizationSchema, userSchema } from "@saas/auth";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function shutdownOrganization(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).delete('/organizations/:slug', {
    schema: {
        tags: ['organizations'],
        summary: 'Shutdown organization',
        security: [{ bearerAuth: [] }],
        params: z.object({
            slug: z.string(),
        }),
        response: {
            204: z.null(),
            400: z.object({
                message: z.string(),
            }),
        }
    }
  }, async (request, reply) => {
    const { slug } = request.params
    
    const userId = await request.getCurrentUserId()
    const { membership, organization } = await request.getUserMembership(slug)


    // Verifica se o usuário possui permissãos para editar a organização
    const authUser = userSchema.parse({
        id: userId,
        role: membership.role,
    })

    const authOrganization = organizationSchema.parse(organization)

    const { cannot } = getUserPermissions(userId, membership.role)

    if (cannot('delete', authOrganization)) {
        throw new UnauthorizedError('You do not have permission to shutdown this organization.')
    }

    await prisma.organization.delete({
        where: { id: organization.id }
    })

    return reply.status(204).send(null)

  }); 
}