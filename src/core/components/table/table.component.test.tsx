import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataList from './table.component';

const columns = [{ key: 'name', header: 'Name' }];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DataList', () => {
  it('renders rows and updates them when data changes without an update depth error', () => {
    const consoleError = vi.spyOn(console, 'error');
    const { rerender } = render(<DataList columns={columns} data={[{ name: 'Aspirin' }, { name: 'Amoxicillin' }]} />);

    expect(screen.getByRole('cell', { name: 'Aspirin' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Amoxicillin' })).toBeInTheDocument();

    rerender(<DataList columns={columns} data={[{ name: 'Paracetamol' }, { name: 'Ibuprofen' }]} />);

    expect(screen.getByRole('cell', { name: 'Paracetamol' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Ibuprofen' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Aspirin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Amoxicillin' })).not.toBeInTheDocument();
    expect(consoleError.mock.calls.flat().join(' ')).not.toMatch(/Maximum update depth/i);
  });

  it('stays on a valid page when data shrinks past the current page', async () => {
    const user = userEvent.setup();
    const data = Array.from({ length: 31 }, (_, index) => ({ name: `Item ${index + 1}` }));
    const { rerender } = render(<DataList columns={columns} data={data} />);

    for (let page = 1; page < 4; page++) {
      await user.click(screen.getByRole('button', { name: 'Next page' }));
    }
    expect(screen.getByRole('cell', { name: 'Item 31' })).toBeInTheDocument();

    rerender(<DataList columns={columns} data={data.slice(0, 11)} />);

    expect(screen.getByRole('cell', { name: 'Item 11' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Item 31' })).not.toBeInTheDocument();
  });

  it('passes a new page size to a server-paged table and goes back to its first page', async () => {
    const user = userEvent.setup();
    const goToPage = vi.fn();
    const onPageSizeChange = vi.fn();
    const data = Array.from({ length: 10 }, (_, index) => ({ name: `Item ${index + 1}` }));
    render(
      <DataList
        columns={columns}
        data={data}
        totalItems={25}
        goToPage={goToPage}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    await user.selectOptions(screen.getByLabelText(/items per page/i), '20');

    expect(onPageSizeChange).toHaveBeenCalledWith(20);
    expect(goToPage).toHaveBeenCalledWith(1);
  });

  it('keeps the page size a server-paged table loaded when it mounts again', () => {
    const data = Array.from({ length: 20 }, (_, index) => ({ name: `Item ${index + 1}` }));
    render(
      <DataList
        columns={columns}
        data={data}
        totalItems={25}
        goToPage={vi.fn()}
        onPageSizeChange={vi.fn()}
        pageSize={20}
      />,
    );

    expect(screen.getByRole('cell', { name: 'Item 20' })).toBeInTheDocument();
    expect(screen.getByLabelText(/items per page/i)).toHaveValue('20');
  });

  it('handles missing and empty data', () => {
    const { rerender } = render(<DataList columns={columns} data={undefined} />);

    expect(screen.getByText('No data to display')).toBeInTheDocument();

    rerender(<DataList columns={columns} data={[]} />);

    expect(screen.getByText('No data to display')).toBeInTheDocument();
  });

  it('keeps toolbar children mounted while displaying the loading skeleton', () => {
    render(
      <DataList columns={columns} data={[]} isLoading>
        {() => <div>Custom toolbar filter</div>}
      </DataList>,
    );

    expect(screen.getByText('Custom toolbar filter')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('keeps toolbar children mounted and shows a retryable error notification instead of empty state or rows', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <DataList
        columns={columns}
        data={[{ name: 'Aspirin' }]}
        error={new Error('Service Unavailable')}
        errorTitle="Couldn't load items"
        onRetry={onRetry}
      >
        {() => <div>Custom toolbar filter</div>}
      </DataList>,
    );

    expect(screen.getByText('Custom toolbar filter')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load items");
    expect(screen.getByRole('alert')).toHaveTextContent('Service Unavailable');
    expect(screen.queryByText('No data to display')).not.toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Aspirin' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('DataList with server paging', () => {
  const rows = (first: number, count: number) =>
    Array.from({ length: count }, (_, index) => ({ name: `Item ${first + index}` }));

  it('shows the page the server sent and keeps the pager on the page the parent holds after loading', async () => {
    const user = userEvent.setup();
    const goToPage = vi.fn();
    const { rerender } = render(
      <DataList columns={columns} data={rows(1, 10)} totalItems={25} goToPage={goToPage} page={1} pageSize={10} />,
    );

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(goToPage).toHaveBeenLastCalledWith(2);

    // The tabs show a skeleton in place of the table while the next page loads
    rerender(<p>Loading</p>);
    rerender(
      <DataList columns={columns} data={rows(11, 10)} totalItems={25} goToPage={goToPage} page={2} pageSize={10} />,
    );
    expect(screen.getByRole('cell', { name: 'Item 11' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(goToPage).toHaveBeenLastCalledWith(3);
  });

  it('shows only the current page when the backend sends every row', () => {
    render(<DataList columns={columns} data={rows(1, 25)} totalItems={25} goToPage={vi.fn()} page={2} pageSize={10} />);

    expect(screen.getByRole('cell', { name: 'Item 11' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Item 20' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Item 1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Item 21' })).not.toBeInTheDocument();
  });
});
