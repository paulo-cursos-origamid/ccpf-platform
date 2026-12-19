"use client";
import { FormActions } from "@/components/ui/forms";

import { useState } from "react";

import { UserRound } from "@/components/icons";
import {
  Button,
  EmailInput,
  Field,
  PasswordInput,
  Select,
  TextInput,
} from "@/components/ui/forms";
import { Modal } from "@/components/ui/overlay/Modal";

import { useCreateUser } from "../../../hooks/client";

import type { User } from "../../../types/user";
import { UserRole } from "../../../types/user-list";

import styles from "./CreateUserModal.module.scss";

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  onCreated?: (user: User) => Promise<void> | void;
}

export function CreateUserModal({
  open,
  onClose,
  onSuccess,
  onCreated,
}: CreateUserModalProps) {
  const { createUser, loading, error } = useCreateUser();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.USER);

  const [validationError, setValidationError] = useState<string | null>(
    null,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setValidationError(null);

    if (!name.trim()) {
      setValidationError("Informe o nome do usuário.");
      return;
    }

    if (!email.trim()) {
      setValidationError("Informe o e-mail do usuário.");
      return;
    }

    if (!password) {
      setValidationError("Informe uma senha.");
      return;
    }

    if (password.length < 8) {
      setValidationError(
        "A senha deve possuir pelo menos 8 caracteres.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setValidationError("As senhas não coincidem.");
      return;
    }

    try {
      const user = await createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      if (onCreated) {
        await onCreated(user);
      }

      await onSuccess();

      handleClose();
    } catch {
      // O erro da API permanece disponível através do hook.
      // Erros do fluxo complementar também impedem o fechamento
      // para que a operação possa ser tratada pelo fluxo chamador.
    }
  }

  function handleClose() {
    if (loading) {
      return;
    }

    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setRole(UserRole.USER);
    setValidationError(null);

    onClose();
  }

  const errorMessage =
    validationError ?? (error instanceof Error ? error.message : null);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Novo usuário"
      closeOnOverlayClick={!loading}
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <Field label="Nome" htmlFor="create-user-name" required>
          <TextInput
            id="create-user-name"
            placeholder="Digite o nome"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            leftIcon={<UserRound size={18} />}
            disabled={loading}
          />
        </Field>

        <Field label="E-mail" htmlFor="create-user-email" required>
          <EmailInput
            id="create-user-email"
            placeholder="Digite o e-mail"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={loading}
          />
        </Field>

        <Field label="Senha" htmlFor="create-user-password" required>
          <PasswordInput
            id="create-user-password"
            placeholder="Digite uma senha"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
          />
        </Field>

        <Field
          label="Confirmar senha"
          htmlFor="create-user-confirm-password"
          required
        >
          <PasswordInput
            id="create-user-confirm-password"
            placeholder="Digite a senha novamente"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={loading}
          />
        </Field>

        <Field label="Perfil de acesso" htmlFor="create-user-role" required>
          <Select
            id="create-user-role"
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            disabled={loading}
          >
            <option value={UserRole.USER}>Usuário</option>
            <option value={UserRole.MANAGER}>Gerente</option>
            <option value={UserRole.SUPPORT}>Suporte</option>
            <option value={UserRole.ADMIN}>Administrador</option>
          </Select>
        </Field>

        {errorMessage && (
          <div className={styles.error} role="alert">
            {errorMessage}
          </div>
        )}

        <FormActions className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </Button>

          <Button type="submit" loading={loading} disabled={loading}>
            Criar usuário
          </Button>
        </FormActions>
      </form>
    </Modal>
  );
}
