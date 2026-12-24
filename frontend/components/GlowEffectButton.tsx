import React from 'react';
import { GlowEffect } from '@/components/core/glow-effect';
import { ArrowRight } from 'lucide-react';

export function GlowEffectButton({
  label = 'Start KYC',
  href = '/kyc',
}: {
  label?: string;
  href?: string;
}) {
  return (
    <div className='relative inline-flex items-center'>
      <GlowEffect
        colors={['#FF5733', '#33FF57', '#3357FF', '#F1C40F']}
        mode='colorShift'
        blur='soft'
        duration={3}
        scale={0.9}
      />
      <a
        href={href}
        className='relative inline-flex items-center gap-1 rounded-md bg-zinc-950 px-2.5 py-1.5 text-sm text-zinc-50 outline outline-1 outline-[#fff2f21f] transition-all hover:bg-zinc-900'
      >
        <span>{label}</span>
        <ArrowRight className='h-4 w-4' />
      </a>
    </div>
  );
}

export default GlowEffectButton;
