import { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const auth = fp(async (app: FastifyInstance) => {
    app.decorateRequest('getCurrentUserId')

    app.addHook("preHandler", async (request) => {
        request.getCurrentUserId = async () => {
            const { sub } = await request.jwtVerify<{ sub: string }>()

            return sub
        }
    })
})
