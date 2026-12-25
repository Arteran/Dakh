interface LightStripProps {
  name: string;
  text: string;
  gradient?: string;
}

/** The light of one slope from the morning to the evening. */
export function LightStrip({ name, text, gradient }: LightStripProps) {
  return (
    <>
      <p>
        <b>{name}</b> <span>{text}</span>
      </p>
      <i style={{ background: gradient }} />
    </>
  );
}
