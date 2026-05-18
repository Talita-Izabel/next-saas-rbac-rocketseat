import { hash } from "bcryptjs";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { BadRequestError } from "../_errors/bad-request-error";

export async function createAccount(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().post("/users", {
        schema: {
            tags: ["auth"],
            summary: "Create a new account",
            body: z.object({ // O que o cliente deve enviar para criar uma conta
                name: z.string(),
                email: z.email(),
                password: z.string().min(6),
            }),
        },
    }, async (request, reply) => {
        const { name, email, password } = request.body

        const userWithSameEmail = await prisma.user.findUnique({
            where: { email }
        })

        if (userWithSameEmail) {
            throw new BadRequestError("Email already in use")
        }

        const [, domain ] = email.split("@") // Pega o domínio do email (ex: "example.com")

        const autoJoinOrganization = await prisma.organization.findFirst({
            where: {
                domain, // Verifica se existe uma organização com o domínio do email
                shouldAttachUsersByDomain: true,
            }
        })

        const passwordHash = await hash(password, 6)

        await prisma.user.create({
            data: {
                name,
                email,
                passwordHash,
                member_on: autoJoinOrganization ? {
                    create: {
                        organizationId: autoJoinOrganization.id,
                    }
                } : undefined // Se existir uma organização para o domínio do email, o usuário será automaticamente adicionado a essa organização
            }
        })

        return reply.status(201).send()

    })
}