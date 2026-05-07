import { AbilityBuilder } from "@casl/ability"

import type { AppAbility } from "."
import type { User } from "./models/user"

type Roles = 'ADMIN' | 'MEMBER'

type PermissionsByRole = (user: User, builder: AbilityBuilder<AppAbility>) => void

export const permissions: Record<Roles, PermissionsByRole> = {
    ADMIN(_, { can }) {
        can('manage', 'all') // Administradores podem gerenciar tudo
    },
    MEMBER(_, { can }) {
        can('invite', 'User') // Membros podem convidar outros usuários
        can('manage', 'Project') // Membros podem criar projetos
    },
}