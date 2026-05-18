import { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { BadRequestError } from "../_errors/bad-request-error";

export async function getProfile(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().register(auth).get("/profile", {
        schema: {
            tags: ["auth"],
            summary: "Get authenticated user's profile",
            security: [{ bearerAuth: [] }],
            response: {
                200: z.object({
                    user: z.object({
                        id: z.string(),
                        name: z.string().nullable(),
                        email: z.string(),
                        avatarUrl: z.string().nullable(),
                    })
                }),
                404: z.object({
                    message: z.string(),
                }),
            }
        }
    }, async (request, reply) => {
        const userId = await request.getCurrentUserId()

        const user = await prisma.user.findUnique({
            select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
            },
            where: { id: userId },
        })

        if (!user) {
            throw new BadRequestError("User not found.")
        }

        return reply.send({ user })
    })
}

