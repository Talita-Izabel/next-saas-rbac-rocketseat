import { hash } from "bcryptjs";
import { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";
import { UnauthorizedError } from "../_errors/unauthorized-error";

export async function resetPassword(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().register(auth).post("/password/reset", {
        schema: {
            tags: ["auth"],
            summary: "Reset password",
            body: z.object({
                code: z.string(),
                password: z.string().min(6),
            }),
            response: {
                204: z.null() // Não queremos expor se o email existe ou não
            }
        }
    }, async (request, reply) => {
        const { code, password } = request.body;

        const tokenFromCode = await prisma.token.findUnique({
            where: {
                id: code,
            }
        });

        if (!tokenFromCode) {
            // Não queremos expor se o email existe ou não
            throw new UnauthorizedError()
        }

        const passwordHash = await hash(password, 6);

        await prisma.user.update({
            where: {
                id: tokenFromCode.userId,
            },
            data: {
                passwordHash,
            }
        });

        return reply.status(204).send(null)
    })
}

