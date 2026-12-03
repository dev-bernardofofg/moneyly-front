export interface MutationCallbacks {
  onSuccess: (data: never) => void;
}

export interface Mutation {
  mutation: MutationCallbacks;
}
