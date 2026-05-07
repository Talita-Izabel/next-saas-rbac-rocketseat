 
import {
  AbilityBuilder,
  type CreateAbility,
  createMongoAbility,
  type MongoAbility
} from '@casl/ability';

import type { User } from './models/user';
import { permissions } from './permissions';
import type { ProjectSubject } from './subjects/project';
import type { UserSubject } from './subjects/user';

type AppAbilities = UserSubject | ProjectSubject | ['manage', 'all'] // Adicione outros recursos conforme necessário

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
