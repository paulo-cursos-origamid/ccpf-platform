/** Estrutura tipada usada pela aplicação para profile Data. */
export interface ProfileData {
  id: string;
  name: string;
  email: string;
}

/** Estrutura tipada usada pela aplicação para update Profile Data. */
export interface UpdateProfileData {
  name?: string;
  email?: string;
}

/** Implementa o acesso persistente relacionado a Profile, encapsulando consultas e comandos. */
export abstract class ProfileRepository {
  /** Executa a operação find By User Id sobre o contexto informado. */
  abstract findByUserId(userId: string): Promise<ProfileData | null>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    userId: string,
    data: UpdateProfileData,
  ): Promise<ProfileData>;
}
