/** Contrato usado pela aplicação para email Verification Notifier. */
export interface EmailVerificationNotifierContract {
  /** Executa a operação sendVerificationEmail sobre o contexto informado. */
  sendVerificationEmail(input: {
    email: string;
    name: string;
    verificationToken: string;
  }): Promise<void>;
}

export const EmailVerificationNotifierContract = Symbol(
  'EmailVerificationNotifierContract',
);
