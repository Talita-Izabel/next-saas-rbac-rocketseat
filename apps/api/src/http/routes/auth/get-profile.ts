import { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { BadRequestError } from "../_errors/bad-request-error";

export async function getProfile(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().get("/profile", {
        schema: {
            tags: ["auth"],
            summary: "Get authenticated user's profile",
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
        const { sub } = await request.jwtVerify<{ sub: string }>() // Verifica o token JWT e extrai o ID do usuário (sub)

        const user = await prisma.user.findUnique({
            select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
            },
            where: { id: sub },
        })

        if (!user) {
            throw new BadRequestError("User not found.")
        }

        return reply.send({ user })
    })
}

