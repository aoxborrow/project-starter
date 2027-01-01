// what a stories file imports from an .astro file, for eslint, which can't read one. `astro check`
// reads the file itself, so it knows the component's real props
declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
