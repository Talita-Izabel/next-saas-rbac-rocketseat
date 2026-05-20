import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function getProjects(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).get(
    '/organizations/:slug/projects', {
    schema: {
        tags: ['projects'],
        summary: 'Get all organization projects',
        security: [{ bearerAuth: [] }],
        params: z.object({
            slug: z.string(),
        }),
        response: {
            200: z.object({
                projects: z.array(
                    z.object({
                        name: z.string(),
                        id: z.string(),
                        slug: z.string(),
                        avatarUrl: z.string().nullable(),
                        organizationId: z.string(),
                        description:  z.string().nullable(),
                        createdAt: z.date(),
                        owner: z.object({
                            name:  z.string().nullable(),
                            id: z.uuid(),
                            avatarUrl:  z.string().nullable(),
                        })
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

    if (cannot('get', 'Project')) {
        throw new UnauthorizedError('You do not have permission to see projects.')
    }

    const projects = await prisma.project.findMany({
        where: {
            organizationId: organization.id,
        },
        select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            avatarUrl: true,
            organizationId: true,
            createdAt: true,
            owner: {
                select: {
                    id: true,
                    name: true,
                    avatarUrl: true,
                }
            }
        },
        orderBy: {
            createdAt: 'desc'
        }
    })

    return reply.status(200).send({ projects })
  }); 
}