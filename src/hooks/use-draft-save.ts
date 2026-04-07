import { useState, useEffect, useCallback, useRef } from 'react';

interface UseDraftSaveOptions<T> {
  key: string;
  initialData: T;
  debounceMs?: number;
  onSave?: (data: T) => void;
  onLoad?: (data: T) => void;
}

interface UseDraftSaveReturn<T> {
  data: T;
  setData: React.Dispatch<React.SetStateAction<T>>;
  updateField: (field: keyof T, value: any) => void;
  saveDraft: () => void;
  loadDraft: () => void;
  clearDraft: () => void;
  hasDraft: boolean;
  lastSaved: Date | null;
  isSaving: boolean;
}

/**
 * Custom hook for auto-saving form data to localStorage with debouncing
 */
export function useDraftSave<T extends Record<string, any>>({
  key,
  initialData,
  debounceMs = 1000,
  onSave,
  onLoad,
}: UseDraftSaveOptions<T>): UseDraftSaveReturn<T> {
  const [data, setData] = useState<T>(initialData);
  const [hasDraft, setHasDraft] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstRender = useRef(true);

  // Save draft to localStorage
  const saveDraft = useCallback(() => {
    try {
      const draftData = {
        data,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(key, JSON.stringify(draftData));
      setLastSaved(new Date());
      setHasDraft(true);
      onSave?.(data);
    } catch (error) {
      console.error('Error saving draft:', error);
    }
  }, [key, data, onSave]);

  // Load draft from localStorage
  const loadDraft = useCallback(() => {
    try {
      const savedDraft = localStorage.getItem(key);
      if (savedDraft) {
        const draftData = JSON.parse(savedDraft);
        setData(draftData.data);
        setLastSaved(new Date(draftData.savedAt));
        setHasDraft(true);
        onLoad?.(draftData.data);
      }
    } catch (error) {
      console.error('Error loading draft:', error);
    }
  }, [key, onLoad]);

  // Clear draft from localStorage
  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(key);
      setHasDraft(false);
      setLastSaved(null);
      setData(initialData);
    } catch (error) {
      console.error('Error clearing draft:', error);
    }
  }, [key, initialData]);

  // Update a single field
  const updateField = useCallback((field: keyof T, value: any) => {
    setData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Auto-save with debouncing
  useEffect(() => {
    // Skip auto-save on first render
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    // Clear previous timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set saving indicator
    setIsSaving(true);

    // Debounced save
    saveTimeoutRef.current = setTimeout(() => {
      saveDraft();
      setIsSaving(false);
    }, debounceMs);

    // Cleanup on unmount
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [data, debounceMs, saveDraft]);

  // Load draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem(key);
    if (savedDraft) {
      loadDraft();
    }
  }, [key, loadDraft]);

  return {
    data,
    setData,
    updateField,
    saveDraft,
    loadDraft,
    clearDraft,
    hasDraft,
    lastSaved,
    isSaving,
  };
}
