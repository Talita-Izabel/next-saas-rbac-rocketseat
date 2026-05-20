import { projectSchema } from "@saas/auth";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { BadRequestError } from "../_errors/bad-request-error";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function deleteProject(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).delete(
    '/organizations/:slug/projects/:projectId', {
    schema: {
        tags: ['projects'],
        summary: 'Create a new project',
        security: [{ bearerAuth: [] }],
        params: z.object({
            slug: z.string(),
            projectId: z.string(),
        }),
        response: {
            204: z.null(),
            400: z.object({
                message: z.string(),
            }),
        }
    }
  }, async (request, reply) => {
    const { slug, projectId } = request.params

    const userId = await request.getCurrentUserId()
    const { membership, organization } = await request.getUserMembership(slug)

    const project = await prisma.project.findUnique({
        where: {
            id: projectId,
            organizationId: organization.id,
        }
    })

    if (!project) {
        throw new BadRequestError('Project not found.')
    }

    // Verifica as permissões do usuário
    const { cannot } = getUserPermissions(userId, membership.role)
    const authProject = projectSchema.parse(project)

    if (cannot('delete', authProject)) {
        throw new UnauthorizedError('You do not have permission to delete a project.')
    }

    await prisma.project.delete({
        where: {
            id: projectId
        }
    })

    return reply.status(204).send(null)
  }); 
}