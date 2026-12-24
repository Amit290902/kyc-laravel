import type { Metadata } from 'next';
import 'sweetalert2/dist/sweetalert2.min.css';
import './globals.css';
export const metadata: Metadata = { title: 'KYC Portal', description: 'KYC Portal Administration Workspace' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
