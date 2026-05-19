import { organizationSchema, userSchema } from "@saas/auth";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { BadRequestError } from "../_errors/bad-request-error";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function transferOrganization(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).patch('/organizations/:slug/owner', {
    schema: {
        tags: ['organizations'],
        summary: 'Transfer organization ownership',
        security: [{ bearerAuth: [] }],
        body: z.object({
            transferToUserId: z.uuid(),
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

    // Verifica se o usuário possui permissãos para editar a organização
    const authUser = userSchema.parse({
        id: userId,
        role: membership.role,
    })

    const authOrganization = organizationSchema.parse(organization)

    const { cannot } = getUserPermissions(userId, membership.role)

    if (cannot('transfer_ownership', authOrganization)) {
        throw new UnauthorizedError('You do not have permission to transfer this organization ownership.')
    }

    const { transferToUserId } = request.body

    const transferToMembership = await prisma.member.findUnique({
        where: {
            organizationId_userId: {
                organizationId: authOrganization.id,
                userId: transferToUserId,
            }
        },
    })

    if (!transferToMembership) {
        throw new BadRequestError('Targer user is not a member of this organization.')
    }

    // Transaction: atualizar o membro e a organização
    await prisma.$transaction([
        prisma.member.update({
            where: {
                organizationId_userId: {
                    organizationId: authOrganization.id,
                    userId: transferToUserId,
                }
            },
            data: {
                role: 'ADMIN',
            }
        }),
        prisma.organization.update({
            where: {
                id: organization.id,
            },
            data: {
                ownerId: transferToUserId,
            }
        })
    ])

    return reply.status(204).send(null)

  }); 
}