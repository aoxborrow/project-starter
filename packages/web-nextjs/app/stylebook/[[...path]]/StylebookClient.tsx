'use client';

import { Stylebook, type Loaders, type Manifest } from '@aoxborrow/stylebook';
import type { StoriesModule } from '@aoxborrow/stylebook/csf';
import { usePathname, useRouter } from 'next/navigation';
import type { ComponentType } from 'react';

type Exports = Record<string, unknown>;

// a file's path from its folder, without the ending the import fixes
const within = (file: string, folder: string, ending: string) =>
  file.slice(folder.length, -ending.length);

const customIcon = async (name: string) => {
  const exports = (await import(`../../../components/icons/${name}.tsx`)) as Exports;
  return [name, exports[name] ?? exports.default] as const;
};

// how the stylebook loads the site's files. Each import() has both ends of its path fixed, so
// the bundler finds every file it can name and gives each a chunk of its own: a new stories
// file, pattern or icon shows up with no list to add it to. All of them are client code
const loaders: Loaders = {
  stories: file =>
    import(
      `../../../components/${within(file, 'components/', '.stories.tsx')}.stories.tsx`
    ) as Promise<StoriesModule>,
  pattern: file =>
    import(
      `../patterns/${within(file, 'app/stylebook/patterns/', '.pattern.tsx')}.pattern.tsx`
    ) as Promise<{ default: ComponentType }>,
  // for the variants the stylebook generates. Only components/ui, since this import takes in
  // every file of the folder it names and a server component can't be bundled for the browser
  component: file =>
    file.startsWith('components/ui/')
      ? (import(
          `../../../components/ui/${within(file, 'components/ui/', '.tsx')}.tsx`
        ) as Promise<Exports>)
      : Promise.reject(new Error(`${file} is not in components/ui`)),
  icons: async group =>
    group.custom
      ? Object.fromEntries(await Promise.all(group.icons.map(icon => customIcon(icon.name))))
      : import('lucide-react'),
};

export function StylebookClient({ manifest }: { manifest: Manifest }) {
  const router = useRouter();
  return (
    <Stylebook
      manifest={manifest}
      loaders={loaders}
      basePath="/stylebook"
      pathname={usePathname()}
      navigate={href => router.push(href)}
    />
  );
}
