import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStockItems } from './stock-items.resource';
import { useStockItemsPages } from './stock-items-table.resource';

vi.mock('./stock-items.resource', () => ({
  useStockItems: vi.fn(),
}));

const mockUseStockItems = vi.mocked(useStockItems);

const lastFilter = () => mockUseStockItems.mock.lastCall?.[0];

describe('useStockItemsPages', () => {
  beforeEach(() => {
    mockUseStockItems.mockReset();
    mockUseStockItems.mockReturnValue({
      items: { results: [], totalCount: 35 },
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItems>);
  });

  it('requests the first page by default', () => {
    const { result } = renderHook(() => useStockItemsPages());

    expect(result.current.currentPage).toBe(1);
    expect(result.current.currentPageSize).toBe(10);
    expect(lastFilter()).toEqual(
      expect.objectContaining({
        startIndex: 0,
        limit: 10,
        q: null,
        totalCount: true,
        isDrug: '',
      }),
    );
  });

  it('sends (page - 1) as startIndex when navigating pages', () => {
    const { result } = renderHook(() => useStockItemsPages());

    act(() => result.current.setCurrentPage(3));

    expect(result.current.currentPage).toBe(3);
    expect(lastFilter()).toEqual(expect.objectContaining({ startIndex: 2, limit: 10 }));
  });

  it('resets to page 1 immediately when searching from page 2 or higher', () => {
    const { result } = renderHook(() => useStockItemsPages());

    act(() => result.current.setCurrentPage(3));
    mockUseStockItems.mockClear();

    act(() => result.current.setSearchString('Paracetamol'));

    expect(result.current.currentPage).toBe(1);
    const requestedFilters = mockUseStockItems.mock.calls.map(([filter]) => filter);
    expect(requestedFilters.filter((filter) => filter.q === 'Paracetamol').map((filter) => filter.startIndex)).toEqual(
      expect.not.arrayContaining([2]),
    );
    expect(lastFilter()).toEqual(expect.objectContaining({ q: 'Paracetamol', startIndex: 0 }));
  });

  it('does not reset currentPage when empty search sync runs while search is still unset', () => {
    const { result } = renderHook(() => useStockItemsPages());

    act(() => result.current.setCurrentPage(2));
    act(() => result.current.setSearchString(''));
    act(() => result.current.setSearchString('   '));
    act(() => result.current.setSearchString(null));

    expect(result.current.currentPage).toBe(2);
    expect(lastFilter()).toEqual(expect.objectContaining({ startIndex: 1, q: null }));
  });

  it('resets to page 1 when clearing an active search query from page 2 or higher', () => {
    const { result } = renderHook(() => useStockItemsPages());

    act(() => result.current.setSearchString('Paracetamol'));
    act(() => result.current.setCurrentPage(2));

    act(() => result.current.setSearchString(''));

    expect(result.current.currentPage).toBe(1);
    expect(lastFilter()).toEqual(expect.objectContaining({ startIndex: 0, q: null }));
  });

  it('resets to page 1 when pageSize changes, but preserves currentPage when pageSize is unchanged', () => {
    const { result } = renderHook(() => useStockItemsPages());

    // Carbon Pagination onChange emits both current page and current pageSize when turning pages
    act(() => {
      result.current.setCurrentPage(3);
      result.current.setPageSize(10);
    });

    expect(result.current.currentPage).toBe(3);
    expect(lastFilter()).toEqual(expect.objectContaining({ startIndex: 2, limit: 10 }));

    act(() => result.current.setPageSize(20));

    expect(result.current.currentPage).toBe(1);
    expect(result.current.currentPageSize).toBe(20);
    expect(lastFilter()).toEqual(expect.objectContaining({ startIndex: 0, limit: 20 }));
  });

  it('resets to page 1 when the drug filter changes and ignores unchanged values', () => {
    const { result } = renderHook(() => useStockItemsPages());

    act(() => result.current.setCurrentPage(2));
    act(() => result.current.setDrug(''));
    expect(result.current.currentPage).toBe(2);

    act(() => result.current.setDrug('true'));
    expect(result.current.currentPage).toBe(1);
    expect(lastFilter()).toEqual(expect.objectContaining({ startIndex: 0, isDrug: 'true' }));
  });

  it('clamps currentPage when totalCount shrinks below the active page', () => {
    const { result, rerender } = renderHook(() => useStockItemsPages());

    act(() => result.current.setCurrentPage(4));
    expect(result.current.currentPage).toBe(4);

    // Loading state with undefined totalCount must not clamp prematurely
    mockUseStockItems.mockReturnValue({
      items: {},
      isLoading: true,
      error: undefined,
    } as ReturnType<typeof useStockItems>);
    rerender();
    expect(result.current.currentPage).toBe(4);

    mockUseStockItems.mockReturnValue({
      items: { results: [], totalCount: 15 },
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItems>);
    rerender();
    expect(result.current.currentPage).toBe(2);

    mockUseStockItems.mockReturnValue({
      items: { results: [], totalCount: 0 },
      isLoading: false,
      error: undefined,
    } as ReturnType<typeof useStockItems>);
    rerender();
    expect(result.current.currentPage).toBe(1);
  });
});
