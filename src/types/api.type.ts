export interface IMutationCallbacks {
  onSuccess: (data: never) => void;
}

export interface IMutation {
  mutation: IMutationCallbacks;
}
