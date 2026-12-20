import type { Category } from './types';
export const MENU: Category[];
export const EQUIVALENTES: Record<string, string>;
export function normalizar(slug: string): string;
export function nombreDeSeccion(slug: string): string;
export function seccionDeNota(n: { category: string; title: string; excerpt?: string }): string;
