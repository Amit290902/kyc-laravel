import RouteGuard from '@/components/RouteGuard';

export const metadata = {
  title: 'KYC Portal',
  description: 'KYC Portal Administration Workspace',
};

export default function Page() {
  return <RouteGuard />;
}
