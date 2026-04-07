import { useMemo } from 'react';

interface FieldConfig {
  key: string;
  required: boolean;
  weight?: number; // Default: required=2, optional=1
}

interface SectionConfig {
  name: string;
  fields: FieldConfig[];
}

interface UseFormCompletionOptions<T extends Record<string, any>> {
  data: T;
  sections: SectionConfig[];
}

interface FieldCompletion {
  key: string;
  filled: boolean;
  required: boolean;
  weight: number;
}

interface SectionCompletion {
  name: string;
  filledFields: number;
  totalFields: number;
  requiredFields: number;
  filledRequiredFields: number;
  percentage: number;
  fields: FieldCompletion[];
  isComplete: boolean;
  hasRequiredMissing: boolean;
}

interface UseFormCompletionReturn {
  overallPercentage: number;
  completedFields: number;
  totalFields: number;
  requiredFieldsCompleted: number;
  totalRequiredFields: number;
  sections: SectionCompletion[];
  canSubmit: boolean;
  missingRequiredFields: string[];
}

/**
 * Custom hook to calculate form completion percentage and track field status
 */
export function useFormCompletion<T extends Record<string, any>>({
  data,
  sections,
}: UseFormCompletionOptions<T>): UseFormCompletionReturn {
  const result = useMemo(() => {
    let totalWeight = 0;
    let filledWeight = 0;
    let completedFields = 0;
    let totalFields = 0;
    let requiredFieldsCompleted = 0;
    let totalRequiredFields = 0;
    const missingRequiredFields: string[] = [];

    const sectionCompletions: SectionCompletion[] = sections.map(section => {
      let sectionWeight = 0;
      let sectionFilledWeight = 0;
      let sectionFilledFields = 0;
      let sectionRequiredFields = 0;
      let sectionFilledRequiredFields = 0;

      const fieldCompletions: FieldCompletion[] = section.fields.map(field => {
        const value = data[field.key];
        const isFilled = value !== null && value !== undefined && value !== '';
        const weight = field.weight ?? (field.required ? 2 : 1);
        
        sectionWeight += weight;
        totalWeight += weight;
        totalFields += 1;

        if (isFilled) {
          sectionFilledWeight += weight;
          filledWeight += weight;
          sectionFilledFields += 1;
          completedFields += 1;
        }

        if (field.required) {
          sectionRequiredFields += 1;
          totalRequiredFields += 1;
          if (isFilled) {
            sectionFilledRequiredFields += 1;
            requiredFieldsCompleted += 1;
          } else {
            missingRequiredFields.push(field.key);
          }
        }

        return {
          key: field.key,
          filled: isFilled,
          required: field.required,
          weight,
        };
      });

      const percentage = sectionWeight > 0 
        ? Math.round((sectionFilledWeight / sectionWeight) * 100) 
        : 0;

      return {
        name: section.name,
        filledFields: sectionFilledFields,
        totalFields: section.fields.length,
        requiredFields: sectionRequiredFields,
        filledRequiredFields: sectionFilledRequiredFields,
        percentage,
        fields: fieldCompletions,
        isComplete: percentage === 100,
        hasRequiredMissing: sectionFilledRequiredFields < sectionRequiredFields,
      };
    });

    const overallPercentage = totalWeight > 0 
      ? Math.round((filledWeight / totalWeight) * 100) 
      : 0;

    const canSubmit = requiredFieldsCompleted === totalRequiredFields;

    return {
      overallPercentage,
      completedFields,
      totalFields,
      requiredFieldsCompleted,
      totalRequiredFields,
      sections: sectionCompletions,
      canSubmit,
      missingRequiredFields,
    };
  }, [data, sections]);

  return result;
}
