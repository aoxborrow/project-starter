// Whether search engines may list this site. It starts hidden: every page and file tells them not to
// index it. At launch, set this to true and deploy. It is a line of code and not an environment
// variable, which could be missing or left over on a server without anyone noticing.
export const ALLOW_INDEXING: boolean = false;
