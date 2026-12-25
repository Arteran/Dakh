export function GuideHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="sg-head">
      <h2>{title}</h2>
      <p className="lead">{text}</p>
    </div>
  );
}
