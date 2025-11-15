import { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import type { Tool, ToolId, CategoryId } from '@/types';

/**
 * Selections state interface
 */
export interface SelectionsState {
  selectedTools: Map<CategoryId, Tool>;
}

/**
 * Selections context value interface
 */
export interface SelectionsContextValue {
  selectedTools: Map<CategoryId, Tool>;
  selectTool: (tool: Tool) => void;
  deselectTool: (categoryId: CategoryId) => void;
  clearSelections: () => void;
  getSelectedTool: (categoryId: CategoryId) => Tool | undefined;
  getAllSelectedTools: () => Tool[];
  isToolSelected: (toolId: ToolId) => boolean;
}

/**
 * Selections context
 */
const SelectionsContext = createContext<SelectionsContextValue | undefined>(undefined);

/**
 * Props for SelectionsProvider
 */
export interface SelectionsProviderProps {
  children: ReactNode;
  initialSelections?: Map<CategoryId, Tool>;
}

/**
 * SelectionsProvider component
 * Manages tool selection state across categories
 */
export function SelectionsProvider({ children, initialSelections }: SelectionsProviderProps) {
  const [selectedTools, setSelectedTools] = useState<Map<CategoryId, Tool>>(
    initialSelections ?? new Map()
  );

  const selectTool = useCallback((tool: Tool) => {
    setSelectedTools((prev) => {
      const next = new Map(prev);
      next.set(tool.categoryId, tool);
      return next;
    });
  }, []);

  const deselectTool = useCallback((categoryId: CategoryId) => {
    setSelectedTools((prev) => {
      const next = new Map(prev);
      next.delete(categoryId);
      return next;
    });
  }, []);

  const clearSelections = useCallback(() => {
    setSelectedTools(new Map());
  }, []);

  const getSelectedTool = useCallback(
    (categoryId: CategoryId) => {
      return selectedTools.get(categoryId);
    },
    [selectedTools]
  );

  const getAllSelectedTools = useCallback(() => {
    return Array.from(selectedTools.values());
  }, [selectedTools]);

  const isToolSelected = useCallback(
    (toolId: ToolId) => {
      return Array.from(selectedTools.values()).some((tool) => tool.id === toolId);
    },
    [selectedTools]
  );

  const value = useMemo(
    () => ({
      selectedTools,
      selectTool,
      deselectTool,
      clearSelections,
      getSelectedTool,
      getAllSelectedTools,
      isToolSelected,
    }),
    [
      selectedTools,
      selectTool,
      deselectTool,
      clearSelections,
      getSelectedTool,
      getAllSelectedTools,
      isToolSelected,
    ]
  );

  return <SelectionsContext.Provider value={value}>{children}</SelectionsContext.Provider>;
}

/**
 * Hook to access selections context
 * @throws Error if used outside SelectionsProvider
 */
export function useSelectionsContext(): SelectionsContextValue {
  const context = useContext(SelectionsContext);
  if (!context) {
    throw new Error('useSelectionsContext must be used within SelectionsProvider');
  }
  return context;
}
