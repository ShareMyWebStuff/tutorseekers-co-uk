type EmptyStateProps = {
  message: string;
};

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-dashed border-[#c8d6e2] bg-[#f8fafc] px-4 py-5 text-sm text-muted-foreground">
      {message}
    </div>
  );
}
