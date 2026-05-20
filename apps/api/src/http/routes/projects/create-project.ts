import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { createSlug } from "../../../utils/create-slug";
import { getUserPermissions } from "../../../utils/get-user-permissions";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function createProject(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).post('/organizations/:slug/projects', {
    schema: {
        tags: ['projects'],
        summary: 'Create a new project',
        security: [{ bearerAuth: [] }],
        body: z.object({
            name: z.string(),
            description: z.string(),
        }),
        params: z.object({
            slug: z.string(),
        }),
        response: {
            201: z.object({
                projectId: z.uuid(),
            }),
            400: z.object({
                message: z.string(),
            }),
        }
    }
  }, async (request, reply) => {
    const { slug } = request.params

    const userId = await request.getCurrentUserId()
    const { membership, organization } = await request.getUserMembership(slug)


    // Verifica as permissões do usuário
    const { cannot } = getUserPermissions(userId, membership.role)

    if (cannot('create', 'Project')) {
        throw new UnauthorizedError('You do not have permission to create a project.')
    }

    const { name, description } = request.body

    const project = await prisma.project.create({
        data: {
            name,
            slug: createSlug(name),
            description,
            ownerId: userId,
            organizationId: organization.id,
        }
    })

    return reply.status(201).send({
        projectId: project.id,
    })

  }); 
}