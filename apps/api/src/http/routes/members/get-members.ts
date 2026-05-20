import { roleSchema } from "@saas/auth";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function getMembers(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).get(
    '/organizations/:slug/members', {
    schema: {
        tags: ['members'],
        summary: 'Get all organization members',
        security: [{ bearerAuth: [] }],
        params: z.object({
            slug: z.string(),
        }),
        response: {
            200: z.object({
                members: z.array(
                    z.object({
                        userId: z.uuid(),
                        id: z.uuid(),
                        role: roleSchema,
                        name: z.string().nullable(),
                        avatarUrl: z.url().nullable(),
                        email: z.email(),
                    })
                )
            }),
        }
    }
  }, async (request, reply) => {
    const { slug } = request.params

    const userId = await request.getCurrentUserId()
    const { membership, organization } = await request.getUserMembership(slug)


    // Verifica as permissões do usuário
    const { cannot } = getUserPermissions(userId, membership.role)

    if (cannot('get', 'User')) {
        throw new UnauthorizedError('You do not have permission to see organization members.')
    }

    const members = await prisma.member.findMany({
        where: {
            organizationId: organization.id,
        },
        select: {
            id: true,
            role: true,
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatarUrl: true,
                }
            }
        },
        orderBy: {
            role: 'asc'
        }
    })

    const memberWithRoles = members.map(({ user: { id: userId, ...user }, ...member }) => {
        return {
            ...user,
            ...member,
            userId
        }
    })

    return reply.status(200).send({ members: memberWithRoles })
  }); 
}