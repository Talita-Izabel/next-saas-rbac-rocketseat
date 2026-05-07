 
import {
  AbilityBuilder,
  type CreateAbility,
  createMongoAbility,
  type MongoAbility
} from '@casl/ability';
import { z } from 'zod';

import type { User } from './models/user';
import { permissions } from './permissions';
import { billingSubject } from './subjects/billing';
import { inviteSubject } from './subjects/invite';
import { organizationSubject } from './subjects/organization';
import { projectSubject } from './subjects/project';
import { userSubject } from './subjects/user';

//type AppAbilities = UserSubject | ProjectSubject | ['manage', 'all'] // Adicione outros recursos conforme necessário

const appAbilitiesSchema = z.union([
  projectSubject,
  userSubject,
  organizationSubject,
  inviteSubject,
  billingSubject,
  
  z.tuple([z.literal('manage'), z.literal('all')]) // Permissão global para administradores
])

type AppAbilities = z.infer<typeof appAbilitiesSchema>

export type AppAbility = MongoAbility<AppAbilities>;
export const createAppAbility = createMongoAbility as CreateAbility<AppAbility>;

export function defineAbilityFor(user: User) {
  const builder = new AbilityBuilder(createAppAbility)

  if (typeof permissions[user.role] !== 'function') {
    throw new Error(`No permissions defined for role: ${user.role}`)
  }

  permissions[user.role](user, builder)

  const ability = builder.build()

  return ability

  // can('invite', 'User'); // Usuário pode convidar outros usuários
  // cannot('delete', 'User'); // Usuário não pode deletar outros usuários

  // export const ability = build()
}
