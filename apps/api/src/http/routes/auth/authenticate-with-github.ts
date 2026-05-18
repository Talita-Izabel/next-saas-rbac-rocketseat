import { env } from "@saas/env";
import { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { BadRequestError } from "../_errors/bad-request-error";

export async function authenticateWithGithub(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().post("/sessions/github", {
        schema: {
            tags: ["auth"],
            summary: "Authenticate with GitHub",
            body: z.object({
                code: z.string(),
            }),
            response: {
                201: z.object({
                    token: z.string(),
                }),
            }
        }
    }, async (request, reply) => {
        const { code } = request.body

        const githubOauthURL = new URL("https://github.com/login/oauth/access_token")

        githubOauthURL.searchParams.set("client_id", env.GITHUB_OAUTH_CLIENT_ID)
        githubOauthURL.searchParams.set("client_secret", env.GITHUB_OAUTH_CLIENT_SECRET)
        githubOauthURL.searchParams.set('redirect_uri', env.GITHUB_OAUTH_CLIENT_REDIRECT_URI)
        githubOauthURL.searchParams.set("code", code)

        const githubAccessTokenResponse = await fetch(githubOauthURL, {
            method: "POST",
            headers: {
                "Accept": "application/json",
            }
        })

        const githubAccessTokenData = await githubAccessTokenResponse.json()

        console.log(githubAccessTokenData)

        const { access_token: githubAccessToken } = z.object({
            access_token: z.string(),
            token_type: z.string('bearer'),
            scope: z.string(),
        }).parse(githubAccessTokenData)

        const githubUserResponse = await fetch("https://api.github.com/user", {
            headers: {
                "Authorization": `Bearer ${githubAccessToken}`,
                "Accept": "application/json",
            }
        })

        const githubUserData = await githubUserResponse.json()

        console.log(githubUserData)

        const { id: githubId, name, email, avatar_url: avatarUrl } = z.object({
            id: z.number().int().transform(String),
            avatar_url: z.url(),
            name: z.string().nullable(),
            email: z.string().nullable(),
        }).parse(githubUserData)

        if (email === null) {
            throw new BadRequestError("Your GitHub account doesn't have a public email. Please make it public or use another authentication method.")
        }


        let user = await prisma.user.findUnique({
            where: {
                email,
            }
        })

        if (!user) {
            user = await prisma.user.create({
                data: {
                    name,
                    email,
                    avatarUrl,
                }
            })
        }


        let account = await prisma.account.findUnique({
            where: {
                provider_userId: {
                    provider: "GITHUB",
                    userId: user.id,
                }
            }
        })

        if (!account) {
            account = await prisma.account.create({
                data: {
                    provider: "GITHUB",
                    providerAccountId: githubId,
                    userId: user.id,
                }
            })
        }


        const token = await reply.jwtSign({
            sub: user.id,
        }, {
            sign: {
                expiresIn: "7d",
            }
        })

        return reply.status(201).send({ token })
    })
}

