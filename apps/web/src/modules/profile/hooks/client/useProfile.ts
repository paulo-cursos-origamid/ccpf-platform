/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
"use client";

import { useCallback, useEffect, useState } from "react";

import { profileService } from "../../services/profile.service";

import type { Profile } from "../../types";

/** Hook React `useProfile` que encapsula estado, efeitos ou consultas relacionadas à sua responsabilidade. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await profileService.get();

      setProfile(response);

      return response;
    } catch (error) {
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadProfile();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [loadProfile]);

  return {
    profile,
    loading,
    error,
    loadProfile,
  };
}
