import { useState, useMemo, useCallback } from 'react';

export interface ValidationRule {
  type: 'required' | 'email' | 'phone' | 'url' | 'minLength' | 'maxLength' | 'min' | 'max' | 'pattern' | 'custom';
  value?: any;
  message: string;
}

export interface FieldValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export interface FormValidation<T extends Record<string, any>> {
  fields: Record<keyof T, FieldValidation>;
  isValid: boolean;
  hasErrors: boolean;
  hasWarnings: boolean;
  errorCount: number;
  warningCount: number;
  touchedFields: Set<keyof T>;
}

interface ValidationConfig {
  [key: string]: ValidationRule[];
}

const VALIDATION_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/,
  url: /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
  passport: /^[A-Z0-9]{6,12}$/i,
  gpa: /^[0-3](\.[0-9]{1,2})?$|^4\.?0{0,2}$/,
};

const VALIDATION_MESSAGES = {
  required: (field: string) => `${field} is required`,
  email: 'Please enter a valid email address (e.g., student@example.com)',
  phone: 'Please enter a valid phone number (e.g., +1234567890 or 123-456-7890)',
  url: 'Please enter a valid URL (e.g., https://example.com)',
  passport: 'Passport number should be 6-12 alphanumeric characters',
  gpa: 'GPA should be between 0.0 and 4.0',
  minLength: (min: number) => `Must be at least ${min} characters`,
  maxLength: (max: number) => `Must be no more than ${max} characters`,
  min: (min: number, field: string) => `${field} must be at least ${min}`,
  max: (max: number, field: string) => `${field} must be no more than ${max}`,
};

/**
 * Custom hook for real-time form validation with helpful messages
 */
export function useFormValidation<T extends Record<string, any>>(
  data: T,
  config: ValidationConfig
) {
  const [touchedFields, setTouchedFields] = useState<Set<keyof T>>(new Set());

  const validateField = useCallback((key: keyof T, value: any): FieldValidation => {
    const rules = config[key as string] || [];
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Skip validation if field hasn't been touched and is empty
    const isEmpty = value === null || value === undefined || value === '';

    for (const rule of rules) {
      // Skip non-required validation if field is empty
      if (isEmpty && rule.type !== 'required') continue;

      switch (rule.type) {
        case 'required':
          if (isEmpty) {
            errors.push(rule.message || VALIDATION_MESSAGES.required(key as string));
          }
          break;

        case 'email':
          if (!isEmpty && !VALIDATION_PATTERNS.email.test(value)) {
            errors.push(rule.message || VALIDATION_MESSAGES.email);
          }
          break;

        case 'phone':
          if (!isEmpty && !VALIDATION_PATTERNS.phone.test(value)) {
            errors.push(rule.message || VALIDATION_MESSAGES.phone);
          }
          break;

        case 'url':
          if (!isEmpty && !VALIDATION_PATTERNS.url.test(value)) {
            errors.push(rule.message || VALIDATION_MESSAGES.url);
          }
          break;

        case 'pattern':
          if (!isEmpty && rule.value && !new RegExp(rule.value).test(value)) {
            errors.push(rule.message);
          }
          break;

        case 'minLength':
          if (!isEmpty && typeof value === 'string' && value.length < rule.value) {
            errors.push(rule.message || VALIDATION_MESSAGES.minLength(rule.value));
          }
          break;

        case 'maxLength':
          if (!isEmpty && typeof value === 'string' && value.length > rule.value) {
            warnings.push(rule.message || VALIDATION_MESSAGES.maxLength(rule.value));
          }
          break;

        case 'min':
          if (!isEmpty && Number(value) < rule.value) {
            errors.push(rule.message || VALIDATION_MESSAGES.min(rule.value, key as string));
          }
          break;

        case 'max':
          if (!isEmpty && Number(value) > rule.value) {
            errors.push(rule.message || VALIDATION_MESSAGES.max(rule.value, key as string));
          }
          break;

        case 'custom':
          if (!isEmpty && typeof rule.value === 'function') {
            const result = rule.value(value, data);
            if (result !== true) {
              errors.push(result || rule.message);
            }
          }
          break;
      }
    }

    // Add helpful suggestions
    if (key === 'email' && isEmpty === false && !value.includes('@')) {
      suggestions.push('Don\'t forget the @ symbol');
    }
    if (key === 'phone' && !isEmpty && !value.startsWith('+')) {
      suggestions.push('Consider adding country code (e.g., +1 for US)');
    }
    if (key === 'gpa' && !isEmpty && Number(value) > 4.0) {
      suggestions.push('Standard GPA scale is 0.0-4.0');
    }
    if (key === 'hsk_level' && !isEmpty && (Number(value) < 1 || Number(value) > 6)) {
      suggestions.push('HSK levels range from 1 (beginner) to 6 (advanced)');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
    };
  }, [config, data]);

  const validation = useMemo(() => {
    const fields = {} as Record<keyof T, FieldValidation>;
    let isValid = true;
    let hasErrors = false;
    let hasWarnings = false;
    let errorCount = 0;
    let warningCount = 0;

    for (const key in data) {
      const fieldValidation = validateField(key as keyof T, data[key]);
      fields[key as keyof T] = fieldValidation;

      if (!fieldValidation.isValid) {
        isValid = false;
        hasErrors = true;
        errorCount += fieldValidation.errors.length;
      }

      if (fieldValidation.warnings.length > 0) {
        hasWarnings = true;
        warningCount += fieldValidation.warnings.length;
      }
    }

    return {
      fields,
      isValid,
      hasErrors,
      hasWarnings,
      errorCount,
      warningCount,
      touchedFields,
    };
  }, [data, validateField, touchedFields]);

  const touchField = useCallback((key: keyof T) => {
    setTouchedFields(prev => new Set(prev).add(key));
  }, []);

  const touchAllFields = useCallback(() => {
    setTouchedFields(new Set(Object.keys(data) as (keyof T)[]));
  }, [data]);

  const resetTouched = useCallback(() => {
    setTouchedFields(new Set());
  }, []);

  return {
    ...validation,
    touchField,
    touchAllFields,
    resetTouched,
    validateField,
  };
}

/**
 * Field-specific validation helper
 */
export function getFieldValidationState(
  field: FieldValidation,
  isTouched: boolean,
  isEmpty: boolean
): 'default' | 'error' | 'warning' | 'success' {
  if (!isTouched && isEmpty) return 'default';
  if (field.errors.length > 0) return 'error';
  if (field.warnings.length > 0) return 'warning';
  if (!isEmpty) return 'success';
  return 'default';
}
