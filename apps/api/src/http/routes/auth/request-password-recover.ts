import { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { auth } from "../../middlewares/auth";

export async function requestPasswordRecover(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().register(auth).post("/password/recover", {
        schema: {
            tags: ["auth"],
            summary: "Request password recovery",
            body: z.object({
                email: z.email(),
            }),
            response: {
                201: z.null() // Não queremos expor se o email existe ou não
            }
        }
    }, async (request, reply) => {
        const { email } = request.body;

        const userFromEmail = await prisma.user.findUnique({
            where: {
                email,
            }
        });

        if (!userFromEmail) {
            // Não queremos expor se o email existe ou não
            return reply.status(201).send(null)
        }

        const { id: code } =  await prisma.token.create({
            data: {
                type: "PASSWORD_RECOVER",
                userId: userFromEmail.id,
            }
        });

        // Envia o email para o usuário com o código de recuperação
        console.log(`Código de recuperação para ${email}: ${code}`);

        return reply.status(201).send(null)
    })
}

