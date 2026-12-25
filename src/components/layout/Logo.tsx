/** `base`: the page of the sections, for links from other pages. */
export function Logo({ base = '' }: { base?: string }) {
  return (
    <a className="logo" href={`${base}#hero`}>
      Дах
    </a>
  );
}
