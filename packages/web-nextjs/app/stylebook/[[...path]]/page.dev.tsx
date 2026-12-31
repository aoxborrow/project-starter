import '@aoxborrow/stylebook/styles.css';
import '@/app/stylebook/stylebook.css';
import { pageTitle, scan } from '@aoxborrow/stylebook/scan';
import type { Metadata } from 'next';
import { StylebookClient } from '@/app/stylebook/[[...path]]/StylebookClient';

// the tab's title is the stylebook's own, which already ends in the site's name
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}): Promise<Metadata> {
  const { path = [] } = await params;
  return {
    title: { absolute: pageTitle(await scan(process.cwd()), `/${path.join('/')}`) },
    robots: { index: false, follow: false },
  };
}

// the stylebook (@aoxborrow/stylebook): the site's design system on one route, served by
// `next dev` only (next.config.ts). The server reads what there is from the source files
// (stylebook.config.ts says where), and the browser loads and draws it
export default async function StylebookPage() {
  return <StylebookClient manifest={await scan(process.cwd())} />;
}
