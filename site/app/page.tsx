import type { Metadata } from 'next';
import { HomePage } from '@/components/Home/HomePage';
import { OG_IMAGE } from '@/config';

const OG_DESCRIPTION =
  'Every frame a pure function of time, real motion blur, loops exact to the pixel, rendered on your own machine. For Claude Code and other coding agents.';

// The home names `/` itself (the layout's `./` is resolved against the page's path), and its own
// title, without the docs' suffix. A page's `openGraph` replaces the layout's: it is whole here.
export const metadata: Metadata = {
  title: { absolute: 'Manovella: product films, written as code' },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'Manovella',
    images: [OG_IMAGE],
    url: '/',
    title: 'Manovella: product films, written as code',
    description: OG_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    images: [OG_IMAGE.url],
    title: 'Manovella: product films, written as code',
    description: OG_DESCRIPTION,
  },
};

export default function Page() {
  return <HomePage />;
}
