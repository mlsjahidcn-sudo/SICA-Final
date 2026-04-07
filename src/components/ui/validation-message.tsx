'use client';

import { cn } from '@/lib/utils';
import { IconAlertCircle, IconAlertTriangle, IconBulb, IconCheck } from '@tabler/icons-react';

interface ValidationMessageProps {
  errors?: string[];
  warnings?: string[];
  suggestions?: string[];
  isValid?: boolean;
  showSuccess?: boolean;
  className?: string;
}

export function ValidationMessage({
  errors = [],
  warnings = [],
  suggestions = [],
  isValid = false,
  showSuccess = false,
  className,
}: ValidationMessageProps) {
  const hasErrors = errors.length > 0;
  const hasWarnings = warnings.length > 0;
  const hasSuggestions = suggestions.length > 0;

  if (!hasErrors && !hasWarnings && !hasSuggestions && !showSuccess) {
    return null;
  }

  return (
    <div className={cn('space-y-1 mt-1', className)}>
      {/* Errors */}
      {errors.map((error, index) => (
        <div
          key={`error-${index}`}
          className="flex items-start gap-1.5 text-xs text-destructive"
        >
          <IconAlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ))}

      {/* Warnings */}
      {warnings.map((warning, index) => (
        <div
          key={`warning-${index}`}
          className="flex items-start gap-1.5 text-xs text-yellow-600 dark:text-yellow-500"
        >
          <IconAlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
          <span>{warning}</span>
        </div>
      ))}

      {/* Suggestions */}
      {suggestions.map((suggestion, index) => (
        <div
          key={`suggestion-${index}`}
          className="flex items-start gap-1.5 text-xs text-blue-600 dark:text-blue-400"
        >
          <IconBulb className="h-3 w-3 mt-0.5 flex-shrink-0" />
          <span>{suggestion}</span>
        </div>
      ))}

      {/* Success */}
      {showSuccess && isValid && !hasErrors && !hasWarnings && (
        <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
          <IconCheck className="h-3 w-3 flex-shrink-0" />
          <span>Looks good!</span>
        </div>
      )}
    </div>
  );
}
