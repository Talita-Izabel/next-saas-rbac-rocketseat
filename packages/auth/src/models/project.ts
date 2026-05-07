import { z } from "zod"

export const projectSchema = z.object({
    __typename: z.literal('Project').default('Project'), // Adiciona o campo __typename com valor fixo 'Project'
    id: z.string(),
    ownerId: z.string(),
})

export type Project = z.infer<typeof projectSchema>