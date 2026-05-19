import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { createSlug } from "../../../utils/create-slug";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";

export async function createOrganization(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>().register(auth).post('/organizations', {
    schema: {
        tags: ['organizations'],
        summary: 'Create a new organization',
        security: [{ bearerAuth: [] }],
        body: z.object({
            name: z.string(),
            domain: z.string().nullish(),
            shouldAttachUsersByDomain: z.boolean().optional(),
        }),
        response: {
            201: z.object({
                organizationId: z.uuid(),
            }),
            400: z.object({
                message: z.string(),
            }),
        }
    }
  }, async (request, reply) => {
    const userId = await request.getCurrentUserId()

    const { name, domain, shouldAttachUsersByDomain } = request.body

    if (domain) {
        const organizationByDomain = await prisma.organization.findUnique({
            where: { domain },
        })

        if (organizationByDomain) {
            return reply.status(400).send({ message: 'Organization with this domain already exists.' })
        }
    }


    const organization = await prisma.organization.create({
        data: {
            name,
            slug: createSlug(name),
            domain,
            shouldAttachUsersByDomain,
            ownerId: userId,
            members: {
                create: {
                    userId,
                    role: 'ADMIN',
                }
            }
        },
    })

    return reply.status(201).send({ organizationId: organization.id  })

  }); 
}