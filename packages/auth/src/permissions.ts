import { AbilityBuilder } from "@casl/ability"

import type { AppAbility } from "."
import type { User } from "./models/user"
import type { Role } from "./roles"

type PermissionsByRole = (user: User, builder: AbilityBuilder<AppAbility>) => void

export const permissions: Record<Role, PermissionsByRole> = {
    ADMIN(_, { can }) {
        can('manage', 'all') // Administradores podem gerenciar tudo
    },
    MEMBER(user, { can }) {
        //can('invite', 'User') // Membros podem convidar outros usuários
        //can('manage', 'Project') // Membros podem criar projetos
        can(['create', 'get'], 'Project') // Membros podem criar e ler projetos
        can(['update', 'delete'], 'Project', { ownerId: { $eq: user.id }}) // Membros podem atualizar e deletar projetos que possuem
    },
    BILLING() {}
}