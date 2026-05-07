/* eslint-disable @typescript-eslint/no-unused-vars */
import {
    AbilityBuilder,
    type CreateAbility,
    createMongoAbility,
    type ForcedSubject,
    type MongoAbility
} from '@casl/ability';

const actions = ['manage', 'invite', 'delete'] as const;
const subjects = ['User', 'all'] as const;

type AppAbilities = [
  typeof actions[number],
  typeof subjects[number] | ForcedSubject<Exclude<typeof subjects[number], 'all'>>
];

export type AppAbility = MongoAbility<AppAbilities>;
export const createAppAbility = createMongoAbility as CreateAbility<AppAbility>;

const { build, can, cannot } = new AbilityBuilder(createAppAbility)

can('invite', 'User'); // Usuário pode convidar outros usuários
cannot('delete', 'User'); // Usuário não pode deletar outros usuários

export const ability = build()
