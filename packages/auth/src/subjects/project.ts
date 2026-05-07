import { z } from "zod"

import { projectSchema } from "../models/project"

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
    z.union([z.literal('Project'), projectSchema]) // o recurso "Project" ou um objeto do tipo "Project"
])

export type ProjectSubject = z.infer<typeof projectSubject>