import { useSessionContext } from '@/providers/session-provider';

/**
 * Custom hook for accessing session data with optimized rendering
 * @returns Session data including user, session status and error
 */
export const useSession = useSessionContext;
