'use client';

export const PublicLayout = ({ children }: React.PropsWithChildren) => {
  return <div className="flex items-center justify-center h-screen bg-background">{children}</div>;
};

export default PublicLayout;
