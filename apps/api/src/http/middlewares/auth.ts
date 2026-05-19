import { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { prisma } from "../lib/prisma";
import { UnauthorizedError } from "../routes/_errors/unauthorized-error";

export const auth = fp(async (app: FastifyInstance) => {
    app.addHook("preHandler", async (request) => {
        request.getCurrentUserId = async () => {
            const { sub } = await request.jwtVerify<{ sub: string }>()

            return sub
        }

        request.getUserMembership = async (slug: string) => {
            const userId = await request.getCurrentUserId()

            const member = await prisma.member.findFirst({
                where: {
                    userId,
                    organization: {
                        slug,
                    },
                },
                include: { organization: true },
            })

            if (!member) {
                throw new UnauthorizedError('You are not a member of this organization.')
            }

            const { organization, ...membership } = member

            return {
                organization,
                membership
            }
        }
    })
})
