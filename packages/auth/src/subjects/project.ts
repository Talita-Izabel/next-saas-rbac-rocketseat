import { z } from "zod"

export const projectSubject = z.tuple([
    // z.union([
    //     z.enum(['create', 'delete', 'manage']), // todas as ações possíveis para o recurso "Project"
    // ]),
    z.union([
        z.literal('manage'),
        z.literal('get'),
        z.literal('create'),
        z.literal('update'),
        z.literal('delete'),
    ]),
    z.literal('Project') // o recurso "Project" em si
])

export type ProjectSubject = z.infer<typeof projectSubject>