"use client";

import {
  forwardRef,
  HTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
  ReactNode,
} from "react";

// ============================================
// Table Container
// ============================================

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
  variant?: "default" | "striped" | "bordered";
  size?: "sm" | "md" | "lg";
  hoverable?: boolean;
  stickyHeader?: boolean;
}

const tableVariants = {
  default: "",
  striped: "[&_tbody_tr:nth-child(even)]:bg-cream-50",
  bordered: "[&_th]:border [&_td]:border border-cream-200",
};

const tableSizes = {
  sm: "[&_th]:px-3 [&_th]:py-2 [&_td]:px-3 [&_td]:py-2 text-sm",
  md: "[&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3 text-sm",
  lg: "[&_th]:px-6 [&_th]:py-4 [&_td]:px-6 [&_td]:py-4 text-base",
};

const Table = forwardRef<HTMLTableElement, TableProps>(
  (
    {
      className = "",
      variant = "default",
      size = "md",
      hoverable = false,
      stickyHeader = false,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div className="w-full overflow-x-auto">
        <table
          ref={ref}
          className={`
            w-full text-left
            ${tableVariants[variant]}
            ${tableSizes[size]}
            ${hoverable ? "[&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-cream-50" : ""}
            ${stickyHeader ? "[&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10" : ""}
            ${className}
          `}
          {...props}
        >
          {children}
        </table>
      </div>
    );
  }
);

Table.displayName = "Table";

// ============================================
// Table Header
// ============================================

interface TableHeaderProps extends HTMLAttributes<HTMLTableSectionElement> {}

const TableHeader = forwardRef<HTMLTableSectionElement, TableHeaderProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <thead
        ref={ref}
        className={`bg-cream-100 ${className}`}
        {...props}
      >
        {children}
      </thead>
    );
  }
);

TableHeader.displayName = "TableHeader";

// ============================================
// Table Body
// ============================================

interface TableBodyProps extends HTMLAttributes<HTMLTableSectionElement> {}

const TableBody = forwardRef<HTMLTableSectionElement, TableBodyProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <tbody
        ref={ref}
        className={`divide-y divide-cream-200 ${className}`}
        {...props}
      >
        {children}
      </tbody>
    );
  }
);

TableBody.displayName = "TableBody";

// ============================================
// Table Footer
// ============================================

interface TableFooterProps extends HTMLAttributes<HTMLTableSectionElement> {}

const TableFooter = forwardRef<HTMLTableSectionElement, TableFooterProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <tfoot
        ref={ref}
        className={`bg-cream-50 border-t border-cream-200 font-medium ${className}`}
        {...props}
      >
        {children}
      </tfoot>
    );
  }
);

TableFooter.displayName = "TableFooter";

// ============================================
// Table Row
// ============================================

interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  selected?: boolean;
}

const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(
  ({ className = "", selected = false, children, ...props }, ref) => {
    return (
      <tr
        ref={ref}
        className={`
          ${selected ? "bg-primary-50" : ""}
          ${className}
        `}
        {...props}
      >
        {children}
      </tr>
    );
  }
);

TableRow.displayName = "TableRow";

// ============================================
// Table Head Cell
// ============================================

interface TableHeadProps extends ThHTMLAttributes<HTMLTableCellElement> {
  sortable?: boolean;
  sortDirection?: "asc" | "desc" | null;
  onSort?: () => void;
}

const TableHead = forwardRef<HTMLTableCellElement, TableHeadProps>(
  (
    {
      className = "",
      sortable = false,
      sortDirection = null,
      onSort,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <th
        ref={ref}
        className={`
          font-medium text-charcoal-700 uppercase tracking-wider text-xs
          text-left
          ${sortable ? "cursor-pointer select-none hover:bg-cream-200 transition-colors" : ""}
          ${className}
        `}
        onClick={sortable ? onSort : undefined}
        {...props}
      >
        <div className="flex items-center gap-2">
          {children}
          {sortable && (
            <span className="inline-flex flex-col">
              <svg
                className={`h-3 w-3 -mb-1 ${sortDirection === "asc" ? "text-charcoal-900" : "text-charcoal-300"}`}
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 5l-8 8h16l-8-8z" />
              </svg>
              <svg
                className={`h-3 w-3 ${sortDirection === "desc" ? "text-charcoal-900" : "text-charcoal-300"}`}
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 19l8-8H4l8 8z" />
              </svg>
            </span>
          )}
        </div>
      </th>
    );
  }
);

TableHead.displayName = "TableHead";

// ============================================
// Table Cell
// ============================================

interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {}

const TableCell = forwardRef<HTMLTableCellElement, TableCellProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <td
        ref={ref}
        className={`text-charcoal-900 ${className}`}
        {...props}
      >
        {children}
      </td>
    );
  }
);

TableCell.displayName = "TableCell";

// ============================================
// Table Caption
// ============================================

interface TableCaptionProps extends HTMLAttributes<HTMLTableCaptionElement> {
  position?: "top" | "bottom";
}

const TableCaption = forwardRef<HTMLTableCaptionElement, TableCaptionProps>(
  ({ className = "", position = "bottom", children, ...props }, ref) => {
    return (
      <caption
        ref={ref}
        className={`
          text-sm text-charcoal-500 py-3
          ${position === "top" ? "caption-top" : "caption-bottom"}
          ${className}
        `}
        {...props}
      >
        {children}
      </caption>
    );
  }
);

TableCaption.displayName = "TableCaption";

// ============================================
// Empty State
// ============================================

interface TableEmptyProps extends HTMLAttributes<HTMLTableRowElement> {
  colSpan: number;
  icon?: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
}

function TableEmpty({
  colSpan,
  icon,
  title = "No data",
  description,
  action,
  className = "",
  ...props
}: TableEmptyProps) {
  return (
    <tr className={className} {...props}>
      <td colSpan={colSpan} className="text-center py-12">
        <div className="flex flex-col items-center gap-3">
          {icon && (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-charcoal-400">
              {icon}
            </div>
          )}
          <div>
            <p className="font-medium text-charcoal-900">{title}</p>
            {description && (
              <p className="mt-1 text-sm text-charcoal-500">{description}</p>
            )}
          </div>
          {action && <div className="mt-2">{action}</div>}
        </div>
      </td>
    </tr>
  );
}

// ============================================
// Loading State
// ============================================

interface TableLoadingProps extends HTMLAttributes<HTMLTableRowElement> {
  colSpan: number;
  rows?: number;
}

function TableLoading({
  colSpan,
  rows = 5,
  className = "",
  ...props
}: TableLoadingProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, index) => (
        <tr key={index} className={`animate-pulse ${className}`} {...props}>
          {Array.from({ length: colSpan }).map((_, cellIndex) => (
            <td key={cellIndex} className="px-4 py-3">
              <div className="h-4 bg-cream-200 rounded w-3/4" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ============================================
// Data Table (Pre-composed)
// ============================================

interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  width?: string;
  align?: "left" | "center" | "right";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T, index: number) => string;
  loading?: boolean;
  emptyState?: {
    icon?: ReactNode;
    title?: string;
    description?: string;
    action?: ReactNode;
  };
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSort?: (column: string) => void;
  onRowClick?: (row: T, index: number) => void;
  selectedRows?: string[];
  variant?: "default" | "striped" | "bordered";
  size?: "sm" | "md" | "lg";
  hoverable?: boolean;
  className?: string;
}

function DataTable<T>({
  columns,
  data,
  keyExtractor,
  loading = false,
  emptyState,
  sortColumn,
  sortDirection,
  onSort,
  onRowClick,
  selectedRows = [],
  variant = "default",
  size = "md",
  hoverable = true,
  className = "",
}: DataTableProps<T>) {
  const alignClasses = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };

  return (
    <Table
      variant={variant}
      size={size}
      hoverable={hoverable}
      className={className}
    >
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead
              key={column.key}
              sortable={column.sortable}
              sortDirection={sortColumn === column.key ? sortDirection ?? null : null}
              onSort={column.sortable ? () => onSort?.(column.key) : undefined}
              style={column.width ? { width: column.width } : undefined}
              className={column.align ? alignClasses[column.align] : ""}
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <TableLoading colSpan={columns.length} />
        ) : data.length === 0 ? (
          <TableEmpty
            colSpan={columns.length}
            icon={emptyState?.icon}
            title={emptyState?.title}
            description={emptyState?.description}
            action={emptyState?.action}
          />
        ) : (
          data.map((row, index) => {
            const key = keyExtractor(row, index);
            const isSelected = selectedRows.includes(key);

            return (
              <TableRow
                key={key}
                selected={isSelected}
                onClick={onRowClick ? () => onRowClick(row, index) : undefined}
                className={onRowClick ? "cursor-pointer" : ""}
              >
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={column.align ? alignClasses[column.align] : ""}
                  >
                    {column.cell(row, index)}
                  </TableCell>
                ))}
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}

// ============================================
// Table Card Wrapper
// ============================================

interface TableCardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  action?: ReactNode;
}

function TableCard({
  title,
  description,
  action,
  children,
  className = "",
  ...props
}: TableCardProps) {
  return (
    <div
      className={`
        bg-white border border-cream-200 rounded-sm shadow-editorial overflow-hidden
        ${className}
      `}
      {...props}
    >
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-cream-200">
          <div>
            {title && (
              <h3 className="font-serif text-lg text-charcoal-900">{title}</h3>
            )}
            {description && (
              <p className="text-sm text-charcoal-500">{description}</p>
            )}
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

// ============================================
// Pagination
// ============================================

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  showFirstLast?: boolean;
  className?: string;
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  showFirstLast = true,
  className = "",
}: PaginationProps) {
  const getVisiblePages = () => {
    const pages: (number | "...")[] = [];
    const showPages = 5;

    if (totalPages <= showPages) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    pages.push(1);

    if (currentPage > 3) {
      pages.push("...");
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push("...");
    }

    pages.push(totalPages);

    return pages;
  };

  const buttonStyles = `
    inline-flex items-center justify-center
    h-8 min-w-8 px-2
    text-sm font-medium
    rounded-sm
    transition-colors
    focus:outline-none focus:ring-2 focus:ring-charcoal-200
    disabled:opacity-50 disabled:cursor-not-allowed
  `;

  return (
    <nav
      className={`flex items-center justify-center gap-1 ${className}`}
      aria-label="Pagination"
    >
      {showFirstLast && (
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className={`${buttonStyles} text-charcoal-600 hover:bg-cream-100`}
          aria-label="First page"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      )}

      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={`${buttonStyles} text-charcoal-600 hover:bg-cream-100`}
        aria-label="Previous page"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {getVisiblePages().map((page, index) => (
        page === "..." ? (
          <span key={`ellipsis-${index}`} className="px-2 text-charcoal-400">
            ...
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`
              ${buttonStyles}
              ${page === currentPage
                ? "bg-charcoal-900 text-white"
                : "text-charcoal-600 hover:bg-cream-100"
              }
            `}
            aria-current={page === currentPage ? "page" : undefined}
          >
            {page}
          </button>
        )
      ))}

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={`${buttonStyles} text-charcoal-600 hover:bg-cream-100`}
        aria-label="Next page"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {showFirstLast && (
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          className={`${buttonStyles} text-charcoal-600 hover:bg-cream-100`}
          aria-label="Last page"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>
      )}
    </nav>
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
  TableEmpty,
  TableLoading,
  DataTable,
  TableCard,
  Pagination,
};
