import RouteGuard from '@/components/RouteGuard';

export const metadata = {
  title: 'Worth Market Research',
  description: 'Worth Market Research Administration Workspace',
};

export function generateStaticParams() {
  const code = process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'R7pQmLxN2VKa';
  const altCode = code.includes('I') ? code.replace(/I/g, 'l') : code.replace(/l/g, 'I');
  const adminCode = process.env.NEXT_PUBLIC_ADMIN_PANEL_ROUTE_CODE || 'XqRkPmVzNt';
  return [
    { secret: code },
    { secret: altCode },
    { secret: code.toLowerCase() },
    { secret: adminCode },
    { secret: adminCode.toLowerCase() },
  ];
}

export default async function Page({ params }: { params: Promise<{ secret: string }> }) {
  const { secret } = await params;
  return <RouteGuard paramSecret={secret} />;
}
