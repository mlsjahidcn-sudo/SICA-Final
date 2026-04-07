import { useState, useCallback, useRef, useEffect } from 'react';

export interface AsyncValidationState {
  isValidating: boolean;
  isValid: boolean | null;
  error: string | null;
  suggestion: string | null;
}

export interface UseAsyncEmailValidationOptions {
  /** Minimum debounce time in ms (default: 500) */
  debounceMs?: number;
  /** API endpoint to check email (default: /api/partner/students/check-email) */
  endpoint?: string;
  /** Auth token for API requests */
  authToken?: string | null;
  /** User ID to exclude from check (for editing existing students) */
  excludeUserId?: string;
}

/**
 * Custom hook for async email validation
 * Checks if email is already registered via API
 */
export function useAsyncEmailValidation(options: UseAsyncEmailValidationOptions = {}) {
  const {
    debounceMs = 500,
    endpoint = '/api/partner/students/check-email',
    authToken,
    excludeUserId,
  } = options;

  const [state, setState] = useState<AsyncValidationState>({
    isValidating: false,
    isValid: null,
    error: null,
    suggestion: null,
  });

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const validateEmail = useCallback(async (email: string) => {
    // Reset state
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Skip if email is empty
    if (!email || email.trim() === '') {
      setState({
        isValidating: false,
        isValid: null,
        error: null,
        suggestion: null,
      });
      return;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setState({
        isValidating: false,
        isValid: false,
        error: 'Please enter a valid email address',
        suggestion: null,
      });
      return;
    }

    // Set validating state
    setState({
      isValidating: true,
      isValid: null,
      error: null,
      suggestion: null,
    });

    // Debounce the API call
    timeoutRef.current = setTimeout(async () => {
      try {
        // Create new abort controller
        abortControllerRef.current = new AbortController();

        // Build URL with query params
        const params = new URLSearchParams({ email });
        if (excludeUserId) {
          params.append('excludeUserId', excludeUserId);
        }

        const response = await fetch(`${endpoint}?${params.toString()}`, {
          signal: abortControllerRef.current.signal,
          headers: authToken ? {
            'Authorization': `Bearer ${authToken}`,
          } : undefined,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to validate email');
        }

        if (data.available) {
          setState({
            isValidating: false,
            isValid: true,
            error: null,
            suggestion: null,
          });
        } else {
          // Email is not available
          let errorMessage = data.message || 'This email is already registered';
          let suggestion: string | null = null;

          if (data.reason === 'already_registered') {
            if (data.existingUser?.role === 'student') {
              suggestion = 'This student already has an account. You can create an application for them instead.';
            } else {
              suggestion = 'This email is registered with a different role.';
            }
          }

          setState({
            isValidating: false,
            isValid: false,
            error: errorMessage,
            suggestion,
          });
        }
      } catch (error) {
        // Ignore abort errors
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        console.error('Error validating email:', error);
        setState({
          isValidating: false,
          isValid: null,
          error: null,
          suggestion: null,
        });
      }
    }, debounceMs);
  }, [debounceMs, endpoint, authToken, excludeUserId]);

  const reset = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setState({
      isValidating: false,
      isValid: null,
      error: null,
      suggestion: null,
    });
  }, []);

  return {
    ...state,
    validateEmail,
    reset,
  };
}
