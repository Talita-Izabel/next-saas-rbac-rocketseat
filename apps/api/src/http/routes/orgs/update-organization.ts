import { organizationSchema, userSchema } from "@saas/auth";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function updateOrganization(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).post('/organizations/:slug', {
    schema: {
        tags: ['organizations'],
        summary: 'Update organization details',
        security: [{ bearerAuth: [] }],
        body: z.object({
            name: z.string(),
            domain: z.string().nullish(),
            shouldAttachUsersByDomain: z.boolean().optional(),
        }),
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

    const { name, domain, shouldAttachUsersByDomain } = request.body


    // Verifica se o usuário possui permissãos para editar a organização
    const authUser = userSchema.parse({
        id: userId,
        role: membership.role,
    })

    const authOrganization = organizationSchema.parse(organization)

    const { cannot } = getUserPermissions(userId, membership.role)

    if (cannot('update', authOrganization)) {
        throw new UnauthorizedError('You do not have permission to update this organization.')
    }

    if (domain) {
        const organizationByDomain = await prisma.organization.findFirst({
            where: { 
                domain, 
                id: { not: organization.id }
            },
        })

        if (organizationByDomain) {
            return reply.status(400).send({ message: 'Organization with this domain already exists.' })
        }
    }

    await prisma.organization.update({
        where: { id: organization.id },
        data: {
            name,
            //slug: createSlug(name),
            domain,
            shouldAttachUsersByDomain,
        },
    })

    return reply.status(204).send(null)

  }); 
}