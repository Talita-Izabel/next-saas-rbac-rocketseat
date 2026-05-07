import { AbilityBuilder } from "@casl/ability"

import type { AppAbility } from "."
import type { User } from "./models/user"
import type { Role } from "./roles"

type PermissionsByRole = (user: User, builder: AbilityBuilder<AppAbility>) => void

export const permissions: Record<Role, PermissionsByRole> = {
    ADMIN(user, { can, cannot }) {
        can('manage', 'all') // Administradores podem gerenciar tudo

        /* As permissões de negação para certa ação, elas não podem ter condicionais 
        , ou seja, tem que negar por completo e DEPOIS liberar aos poucos com condicionais
        */
        cannot(['transfer_ownership', 'update'], 'Organization') // Administradores não podem transferir a propriedade da organização
        can(['transfer_ownership', 'update'], 'Organization', { ownerId: { $eq: user.id } }) // Administradores podem transferir a propriedade da organização se forem os proprietários atuais
    },

    MEMBER(user, { can }) {
        can('get', 'User') // Membros podem visualizar outros usuários
        can(['create', 'get'], 'Project') // Membros podem criar e visualizar projetos
        can(['update', 'delete'], 'Project', { ownerId: { $eq: user.id } }) // Membros podem atualizar e deletar projetos que eles próprios criaram
    },

    BILLING(_, { can }) {
        can('manage', 'Billing') // Usuários com papel de billing podem gerenciar informações de cobrança
    }
}